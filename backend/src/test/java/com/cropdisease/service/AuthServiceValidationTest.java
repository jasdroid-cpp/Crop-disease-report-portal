package com.cropdisease.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

/**
 * These checks run before any database call, so the tests need no MySQL.
 */
class AuthServiceValidationTest {

    private final AuthService service = new AuthService();

    @Test
    void fullNameIsRequired() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.register("  ", "farmer@example.com", "9876543210", "TestPass123", "farmer")
        );

        assertEquals("Full name is required.", error.getMessage());
    }

    @Test
    void emailMustBeValid() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.register("Farmer", "not-an-email", "9876543210", "TestPass123", "farmer")
        );

        assertEquals("Enter a valid email address.", error.getMessage());
    }

    @Test
    void mobileNumberIsRequired() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.register("Farmer", "farmer@example.com", " ", "TestPass123", "farmer")
        );

        assertEquals("Mobile number is required.", error.getMessage());
    }

    @Test
    void passwordMustHaveEightCharacters() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.register("Farmer", "farmer@example.com", "9876543210", "short1", "farmer")
        );

        assertEquals("Password must contain at least 8 characters.", error.getMessage());
    }

    @Test
    void roleMustBeFarmerOrUser() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.register("Farmer", "farmer@example.com", "9876543210", "TestPass123", "admin")
        );

        assertEquals("Invalid user role.", error.getMessage());
    }

    @Test
    void loginNeedsEmailAndPassword() {
        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.login("", "")
        );

        assertEquals("Email and password are required.", error.getMessage());
    }
}
