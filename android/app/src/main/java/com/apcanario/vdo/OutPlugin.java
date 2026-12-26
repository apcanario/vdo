package com.apcanario.vdo;

import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.annotation.RequiresApi;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Save and Share. The web view of Android has no download and no share sheet, so src/shell/native.ts hands the files over here:
 * begin() makes a folder for this export and deletes shared ones that are older than a day, write({ name, offset, data }) adds one piece in base64, and then
 * save({ files }) copies them into Downloads or share({ files }) opens the share sheet, each file as { name, type, bytes }.
 * A piece that is not the next one and a file that is not whole are refused: a broken film never leaves the app.
 * Downloads needs Android 10. Before it, that takes a permission for all files, which the app does not ask for: save() answers
 * { saved: false }, and the page opens the share sheet.
 * Capacitor calls this on a thread of its own, one call after the other: the picture does not wait.
 */
@CapacitorPlugin(name = "Out")
public class OutPlugin extends Plugin {

    private static final class Item {

        File file;
        String type;
    }

    private static final long DAY = 24 * 60 * 60 * 1000L;
    /** The folder of this export. Each one has its own: a mail that is not sent yet may still read a film of the one before. */
    private File folder;

    /** The folder with all exports; res/xml/file_paths.xml names it. */
    private File all() {
        return new File(getContext().getCacheDir(), "out");
    }

    private static void empty(File d) {
        File[] files = d.listFiles();
        if (files != null) for (File f : files) f.delete();
        d.delete();
    }

    /** The files of this export are in Downloads, or they are not whole: nobody needs them here, and they take the room of a film. */
    private void drop() {
        if (folder != null) empty(folder);
        folder = null;
    }

    @PluginMethod
    public void begin(PluginCall call) {
        long now = System.currentTimeMillis();
        File[] old = all().listFiles();
        if (old != null) for (File d : old) {
            if (now - d.lastModified() < DAY) continue;
            empty(d);
        }
        File made = new File(all(), String.valueOf(now));
        while (made.exists()) made = new File(all(), String.valueOf(++now));
        if (!made.mkdirs()) {
            call.reject("no folder");
            return;
        }
        folder = made;
        call.resolve();
    }

    @PluginMethod
    public void write(PluginCall call) {
        String name = OutName.clean(call.getString("name")), data = call.getString("data");
        Integer offset = call.getInt("offset");
        if (folder == null || name == null || data == null || offset == null) {
            call.reject("begin, and then name, offset and data are needed");
            return;
        }
        File f = new File(folder, name);
        if (f.length() != offset) {
            call.reject("this is not the next piece");
            return;
        }
        try (OutputStream out = new FileOutputStream(f, true)) {
            out.write(Base64.decode(data, Base64.DEFAULT));
        } catch (IOException | IllegalArgumentException e) {
            drop();
            call.reject("not written: " + e.getMessage(), e);
            return;
        }
        call.resolve();
    }

    /** The files of a call, each one whole. */
    private List<Item> items(PluginCall call) throws IOException, JSONException {
        JSArray list = call.getArray("files");
        if (folder == null || list == null || list.length() == 0) throw new IOException("no files");
        List<Item> all = new ArrayList<>();
        for (int i = 0; i < list.length(); i++) {
            JSONObject o = list.getJSONObject(i);
            String name = OutName.clean(o.getString("name"));
            if (name == null) throw new IOException("a file has no name");
            Item it = new Item();
            it.file = new File(folder, name);
            it.type = o.optString("type").isEmpty() ? "application/octet-stream" : o.getString("type");
            if (!it.file.isFile() || it.file.length() != o.getLong("bytes")) throw new IOException(name + " is not whole");
            all.add(it);
        }
        return all;
    }

    @PluginMethod
    public void save(PluginCall call) {
        JSObject answer = new JSObject();
        try {
            List<Item> all = items(call);
            boolean can = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q;
            if (can) toDownloads(all);
            if (can) drop();
            answer.put("saved", can);
            call.resolve(answer);
        } catch (IOException | JSONException | RuntimeException e) {
            drop();
            call.reject("not saved: " + e.getMessage(), e);
        }
    }

    /** All of them, or none. */
    @RequiresApi(Build.VERSION_CODES.Q)
    private void toDownloads(List<Item> all) throws IOException {
        ContentResolver to = getContext().getContentResolver();
        List<Uri> made = new ArrayList<>();
        try {
            for (Item it : all) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.Downloads.DISPLAY_NAME, it.file.getName());
                v.put(MediaStore.Downloads.MIME_TYPE, it.type);
                v.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                v.put(MediaStore.Downloads.IS_PENDING, 1);
                Uri uri = to.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (uri == null) throw new IOException("Downloads refused the file");
                made.add(uri);
                try (InputStream in = new FileInputStream(it.file); OutputStream out = to.openOutputStream(uri)) {
                    if (out == null) throw new IOException("Downloads gave no place");
                    byte[] part = new byte[64 * 1024];
                    for (int n; (n = in.read(part)) > 0; ) out.write(part, 0, n);
                }
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.Downloads.IS_PENDING, 0);
            for (Uri uri : made) to.update(uri, done, null, null);
        } catch (IOException | RuntimeException e) {
            for (Uri uri : made) to.delete(uri, null, null);
            throw e;
        }
    }

    @PluginMethod
    public void share(PluginCall call) {
        try {
            List<Item> all = items(call);
            ArrayList<Uri> uris = new ArrayList<>();
            String type = all.get(0).type;
            for (Item it : all) {
                uris.add(FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", it.file));
                if (!it.type.equals(type)) type = "*/*";
            }
            Intent send = new Intent(uris.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(type);
            if (uris.size() > 1) send.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
            else send.putExtra(Intent.EXTRA_STREAM, uris.get(0));
            ClipData clip = ClipData.newRawUri(all.get(0).file.getName(), uris.get(0));
            for (int i = 1; i < uris.size(); i++) clip.addItem(new ClipData.Item(uris.get(i)));
            send.setClipData(clip);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent sheet = Intent.createChooser(send, null);
            getActivity().runOnUiThread(() -> {
                try {
                    getActivity().startActivity(sheet);
                    call.resolve();
                } catch (RuntimeException e) {
                    call.reject("not shared: " + e.getMessage(), e);
                }
            });
        } catch (IOException | JSONException | RuntimeException e) {
            call.reject("not shared: " + e.getMessage(), e);
        }
    }
}
