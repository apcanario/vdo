package com.apcanario.vdo;

import static org.junit.Assert.assertEquals;

import java.util.Locale;
import org.junit.Test;

public class WireTest {

    @Test
    public void theStateIsTheJsonOfTheContract() {
        assertEquals("{\"state\":\"ready\",\"w\":1920,\"h\":1080,\"hz\":60}", Wire.state(false, 1920, 1080, 59.94f));
        assertEquals("{\"state\":\"on\",\"w\":3840,\"h\":2160,\"hz\":30}", Wire.state(true, 3840, 2160, 30f));
    }

    @Test
    public void thePhoneMayHaveAnyLanguage() {
        Locale was = Locale.getDefault();
        try {
            Locale.setDefault(Locale.forLanguageTag("ar-EG-u-nu-arab"));
            assertEquals("{\"state\":\"on\",\"w\":1920,\"h\":1080,\"hz\":60}", Wire.state(true, 1920, 1080, 60f));
        } finally {
            Locale.setDefault(was);
        }
    }

    @Test
    public void aTextComesOutOfTheStringAsItWas() {
        assertEquals("\"{\\\"k\\\":\\\"go\\\"}\"", Wire.quote("{\"k\":\"go\"}"));
        assertEquals("\"a\\\\b\\u000ac\\u2028\\ud83d\\ude00\"", Wire.quote("a\\b\nc\u2028\ud83d\ude00"));
        assertEquals("window.f&&window.f(\"x\")", Wire.call("f", "x"));
    }
}
