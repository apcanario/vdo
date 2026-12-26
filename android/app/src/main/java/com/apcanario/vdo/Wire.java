package com.apcanario.vdo;

import java.util.Locale;

/** The texts between the app and its two pages (docs/play-output.md). No Android in it, so it is tested without a device. */
final class Wire {

    static final String NONE = "{\"state\":\"none\"}";

    private Wire() {}

    /** What `VdoDisplay.state()` says while there is a display. */
    static String state(boolean on, int w, int h, float hz) {
        return String.format(Locale.ROOT, "{\"state\":\"%s\",\"w\":%d,\"h\":%d,\"hz\":%d}", on ? "on" : "ready", w, h, Math.round(hz));
    }

    /** One call of a function of the page with one text. A page that does not have the function yet misses nothing: it asks for the start. */
    static String call(String name, String text) {
        return "window." + name + "&&window." + name + "(" + quote(text) + ")";
    }

    /** The text as a string of JavaScript. */
    static String quote(String text) {
        StringBuilder out = new StringBuilder(text.length() + 64).append('"');
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c == '"' || c == '\\') out.append('\\').append(c);
            else if (c < ' ' || c == '\u2028' || c == '\u2029' || Character.isSurrogate(c)) out.append(String.format(Locale.ROOT, "\\u%04x", (int) c));
            else out.append(c);
        }
        return out.append('"').toString();
    }
}
