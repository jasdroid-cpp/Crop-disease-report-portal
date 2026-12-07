
package com.cropdisease.service;

import at.favre.lib.crypto.bcrypt.BCrypt;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public final class PasswordUtil {

    private static final int COST_FACTOR = 12;

    private PasswordUtil() {
        // Prevent object creation
    }

    // Generate BCrypt password hash
    public static String hashPassword(String password) {

        if (password == null || password.isBlank()) {
            throw new IllegalArgumentException(
                "Password cannot be empty."
            );
        }

        byte[] encoded =
            password.getBytes(StandardCharsets.UTF_8);

        try {
            if (encoded.length > 72) {
                throw new IllegalArgumentException(
                    "Password must not exceed 72 UTF-8 bytes."
                );
            }
        } finally {
            Arrays.fill(encoded, (byte) 0);
        }

        char[] passwordChars = password.toCharArray();

        try {
            return BCrypt.withDefaults().hashToString(
                COST_FACTOR,
                passwordChars
            );
        } finally {
            Arrays.fill(passwordChars, '\0');
        }
    }

    // Verify password during login
    public static boolean verifyPassword(
            String password,
            String storedHash
    ) {

        if (password == null || storedHash == null
                || password.isBlank()) {
            return false;
        }

        char[] passwordChars = password.toCharArray();

        try {
            return BCrypt.verifyer()
                    .verify(passwordChars, storedHash)
                    .verified;

        } catch (IllegalArgumentException e) {
            return false;

        } finally {
            Arrays.fill(passwordChars, '\0');
        }
    }
}
