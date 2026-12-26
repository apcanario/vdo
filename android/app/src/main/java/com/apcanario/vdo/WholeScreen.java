package com.apcanario.vdo;

import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebChromeClient;

/**
 * The page asks for the whole screen (src/play/whole.ts). The client of Capacitor ends that in the same moment, and then the page
 * goes back to its keys. This one gives it: the view of the page over everything, and no bars of the phone.
 */
final class WholeScreen extends BridgeWebChromeClient {

    private final Window window;
    private View whole;
    private CustomViewCallback ended;

    WholeScreen(Bridge bridge) {
        super(bridge);
        window = bridge.getActivity().getWindow();
    }

    private WindowInsetsControllerCompat bars() {
        return WindowCompat.getInsetsController(window, window.getDecorView());
    }

    @Override
    public void onShowCustomView(View view, CustomViewCallback callback) {
        if (whole != null) {
            callback.onCustomViewHidden();
            return;
        }
        whole = view;
        ended = callback;
        ((ViewGroup) window.getDecorView()).addView(view, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        bars().setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars().hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onHideCustomView() {
        if (whole == null) return;
        ((ViewGroup) window.getDecorView()).removeView(whole);
        whole = null;
        bars().show(WindowInsetsCompat.Type.systemBars());
        ended.onCustomViewHidden();
        ended = null;
    }
}
