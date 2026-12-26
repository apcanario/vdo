package com.apcanario.vdo;

import android.app.Presentation;
import android.content.Context;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Display;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

/**
 * The page on the second display: index.html#output, the same files as on the phone, with only the picture.
 * It has an address of its own, so the service worker and the storage of the page on the phone are not its own.
 */
final class TvPage extends Presentation {

    private static final String PAGE = "https://" + WebViewAssetLoader.DEFAULT_DOMAIN + "/index.html#output";
    private final Object side;
    private WebView web;

    TvPage(Context activity, Display display, java.util.function.Function<TvPage, Object> side) {
        super(activity, display);
        this.side = side.apply(this);
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        // The keys, Back and the focus stay with the page on the phone: it sets the pace of both.
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView()).hide(WindowInsetsCompat.Type.systemBars());

        WebViewAssetLoader.AssetsPathHandler assets = new WebViewAssetLoader.AssetsPathHandler(getContext());
        WebViewAssetLoader files = new WebViewAssetLoader.Builder().addPathHandler("/", path -> assets.handle("public/" + path)).build();
        web = new WebView(getContext());
        web.setBackgroundColor(Color.BLACK);
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.setWebViewClient(
            new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    return files.shouldInterceptRequest(request.getUrl());
                }

                /** It goes nowhere else. */
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return true;
                }
            }
        );
        web.addJavascriptInterface(side, DisplayPlugin.NAME);
        setContentView(web, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(PAGE);
    }

    void run(String script) {
        if (web != null) web.evaluateJavascript(script, null);
    }

    /** After it is dismissed: the page stops, and gives its memory back. */
    void end() {
        if (web == null) return;
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        web = null;
    }
}
