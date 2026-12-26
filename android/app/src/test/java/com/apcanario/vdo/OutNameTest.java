package com.apcanario.vdo;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.junit.Test;

public class OutNameTest {

    @Test
    public void aGoodNameStays() {
        assertEquals("vdo swiss 8 s.mp4", OutName.clean("vdo swiss 8 s.mp4"));
        assertEquals("câmara.mp4", OutName.clean("câmara.mp4"));
    }

    @Test
    public void noPathComesThrough() {
        assertEquals("_.._x.mp4", OutName.clean("../../x.mp4"));
        assertEquals("_data_x.mp4", OutName.clean("/data/x.mp4"));
        assertEquals("a_b.mp4", OutName.clean("a\\b.mp4"));
    }

    @Test
    public void nothingIsNoName() {
        assertNull(OutName.clean(null));
        assertNull(OutName.clean("  "));
        assertNull(OutName.clean(".."));
    }

    @Test
    public void aLongNameKeepsItsEnd() {
        String s = OutName.clean("x".repeat(300) + ".mp4");
        assertEquals(OutName.MOST, s.length());
        assertEquals(".mp4", s.substring(OutName.MOST - 4));
    }
}
