package com.cropdisease.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class PasswordUtilTest {

    @Test
    void hashCanBeVerified() {
        String hash = PasswordUtil.hashPassword("CorrectPass123");

        assertTrue(PasswordUtil.verifyPassword("CorrectPass123", hash));
    }

    @Test
    void wrongPasswordIsRejected() {
        String hash = PasswordUtil.hashPassword("CorrectPass123");

        assertFalse(PasswordUtil.verifyPassword("WrongPass123", hash));
    }

    @Test
    void samePasswordGivesDifferentHashes() {
        String first = PasswordUtil.hashPassword("CorrectPass123");
        String second = PasswordUtil.hashPassword("CorrectPass123");

        assertNotEquals(first, second);
    }

    @Test
    void hashUsesCost12() {
        String hash = PasswordUtil.hashPassword("CorrectPass123");

        assertTrue(hash.startsWith("$2a$12$"), "Unexpected hash prefix: " + hash);
    }

    @Test
    void emptyPasswordIsRejected() {
        assertThrows(
            IllegalArgumentException.class,
            () -> PasswordUtil.hashPassword("")
        );
    }

    @Test
    void passwordOver72BytesIsRejected() {
        String tooLong = "a".repeat(73);

        assertThrows(
            IllegalArgumentException.class,
            () -> PasswordUtil.hashPassword(tooLong)
        );
    }

    @Test
    void blankPasswordNeverVerifies() {
        String hash = PasswordUtil.hashPassword("CorrectPass123");

        assertFalse(PasswordUtil.verifyPassword("", hash));
        assertFalse(PasswordUtil.verifyPassword(null, hash));
        assertFalse(PasswordUtil.verifyPassword("CorrectPass123", null));
    }
}
