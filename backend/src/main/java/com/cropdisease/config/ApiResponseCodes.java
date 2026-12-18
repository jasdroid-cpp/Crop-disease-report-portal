package com.cropdisease.config;

/**
 * Centralized HTTP status code constants for API responses.
 * Provides consistent error messaging and easier code maintenance.
 */
public final class ApiResponseCodes {

    private ApiResponseCodes() {
        // Prevent instantiation
    }

    /**
     * Client error responses
     */
    public static final int BAD_REQUEST = 400;
    public static final int UNAUTHORIZED = 401;
    public static final int FORBIDDEN = 403;
    public static final int NOT_FOUND = 404;
    public static final int CONFLICT = 409;
    public static final int RATE_LIMITED = 429;
    public static final int REQUEST_ENTITY_TOO_LARGE = 413;

    /**
     * Server error responses
     */
    public static final int INTERNAL_SERVER_ERROR = 500;
    public static final int SERVICE_UNAVAILABLE = 503;
}
