package com.apcanario.vdo;

import android.content.Context;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.os.Handler;
import android.os.Looper;
import android.view.Display;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import com.getcapacitor.Plugin;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The TV on a cable: `window.VdoDisplay` for the page on the phone and for the page on the TV (docs/play-output.md).
 * It opens and closes the page on the TV, and carries texts between the two: in order, none lost. It does not read them.
 * Everything here happens on the main thread. Only the calls of a page come on another one, and they are put into its queue.
 */
@CapacitorPlugin(name = "Display")
public class DisplayPlugin extends Plugin implements DisplayManager.DisplayListener {

    static final String NAME = "VdoDisplay";
    private final Handler main = new Handler(Looper.getMainLooper());
    private volatile String state = Wire.NONE;
    private DisplayManager displays;
    private TvPage tv;
    /** The app is in front, or at least seen. */
    private boolean started;

    /** What one page sees. `of`: the page on the TV, or null for the one on the phone. Only the phone opens and closes. */
    private final class Side {

        private final TvPage of;

        Side(TvPage of) {
            this.of = of;
        }

        @JavascriptInterface
        public String state() {
            return state;
        }

        @JavascriptInterface
        public void open() {
            if (of == null) main.post(DisplayPlugin.this::open);
        }

        @JavascriptInterface
        public void close() {
            if (of == null) main.post(DisplayPlugin.this::close);
        }

        @JavascriptInterface
        public void send(String text) {
            main.post(() -> carry(of, text));
        }
    }

    /** Capacitor calls it before the page is loaded, so the page has `VdoDisplay` from its first line on. */
    @Override
    public void load() {
        displays = (DisplayManager) getContext().getSystemService(Context.DISPLAY_SERVICE);
        displays.registerDisplayListener(this, main);
        bridge.getWebView().addJavascriptInterface(new Side(null), NAME);
        look();
    }

    private Display cable() {
        Display[] all = displays.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION);
        return all.length > 0 ? all[0] : null;
    }

    /** What is true now; the page on the phone hears of each change. */
    @SuppressWarnings("deprecation") // getRealSize: its follower needs a window on that display
    private void look() {
        Display d = tv != null ? tv.getDisplay() : cable();
        String now = Wire.NONE;
        if (d != null) {
            Point size = new Point();
            d.getRealSize(size);
            now = Wire.state(tv != null, size.x, size.y, d.getRefreshRate());
        }
        if (now.equals(state)) return;
        state = now;
        tell("onVdoDisplay", now);
    }

    private void tell(String name, String text) {
        bridge.getWebView().evaluateJavascript(Wire.call(name, text), null);
    }

    /** From one page to the other. A page that is closed says nothing any more. */
    private void carry(TvPage from, String text) {
        if (tv == null) return;
        if (from == null) tv.run(Wire.call("onVdoDisplayMessage", text));
        else if (from == tv) tell("onVdoDisplayMessage", text);
    }

    private void open() {
        Display d = cable();
        if (tv != null || d == null || !started) return;
        TvPage page = new TvPage(getActivity(), d, Side::new);
        try {
            page.show();
        } catch (WindowManager.InvalidDisplayException e) {
            page.end(); // the cable was pulled in this moment, and the page is made already
            look();
            return;
        }
        tv = page;
        // Android takes it away by itself when the display goes
        page.setOnDismissListener(x -> {
            if (tv == page) gone();
        });
        getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        look();
    }

    private void close() {
        if (tv != null) gone();
    }

    private void gone() {
        TvPage page = tv;
        tv = null;
        page.dismiss();
        page.end();
        getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        look();
    }

    @Override
    public void onDisplayAdded(int id) {
        look();
    }

    @Override
    public void onDisplayChanged(int id) {
        look();
    }

    @Override
    public void onDisplayRemoved(int id) {
        if (tv != null && tv.getDisplay().getDisplayId() == id) gone();
        else look();
    }

    @Override
    protected void handleOnStart() {
        started = true;
    }

    /** The app is no longer in front, so its film stands: the TV does not keep a picture that stands. The person opens it again with Output. */
    @Override
    protected void handleOnStop() {
        started = false;
        close();
    }

    @Override
    protected void handleOnDestroy() {
        close();
        displays.unregisterDisplayListener(this);
        main.removeCallbacksAndMessages(null);
    }
}
