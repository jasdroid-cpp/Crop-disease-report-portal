package com.cropdisease.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class MediaStorageNameTest {

    @Test
    void generatedNamesAreSafe() {
        assertTrue(MediaStorage.isSafeName("0123456789abcdef0123456789abcdef.jpg"));
        assertTrue(MediaStorage.isSafeName("0123456789abcdef0123456789abcdef.mp4"));
    }

    @Test
    void otherNamesAreRefused() {
        assertFalse(MediaStorage.isSafeName(null));
        assertFalse(MediaStorage.isSafeName(""));
        assertFalse(MediaStorage.isSafeName("photo.jpg"));
        assertFalse(MediaStorage.isSafeName("../photo.jpg"));
        assertFalse(MediaStorage.isSafeName("C:/photos/photo.jpg"));
        assertFalse(MediaStorage.isSafeName("0123456789abcdef0123456789abcdef.exe"));
    }

    @Test
    void extensionFollowsContentType() {
        assertEquals(".jpg", MediaStorage.extensionFor("image/jpeg"));
        assertEquals(".png", MediaStorage.extensionFor("image/png"));
        assertEquals(".webp", MediaStorage.extensionFor("image/webp"));
        assertEquals(".mp4", MediaStorage.extensionFor("video/mp4"));
        assertEquals(".webm", MediaStorage.extensionFor("video/webm"));
        assertEquals(".mov", MediaStorage.extensionFor("video/quicktime"));
        assertEquals(".jpg", MediaStorage.extensionFor(null));
        assertEquals(".jpg", MediaStorage.extensionFor("application/octet-stream"));
    }
}
