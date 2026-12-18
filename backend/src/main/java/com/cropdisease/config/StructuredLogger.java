package com.cropdisease.config;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Map;

/**
 * Structured logging utility for production-quality logging.
 *
 * Replaces System.err.println() with proper logging framework equivalents.
 * Provides consistent log format, levels, and structured data.
 *
 * LOG LEVELS:
 * - DEBUG: Detailed information for debugging (development)
 * - INFO: General operational messages (system events)
 * - WARN: Potential issues that don't prevent operation
 * - ERROR: Errors that require attention but don't stop the app
 *
 * LOG FORMATS:
 * - Simple: Not structured (for compatibility with System.err)
 * - Structured: JSON format for log aggregation systems (like ELK, Splunk)
 *
 * USAGE:
 *   StructuredLogger.info("User login", Map.of("userId", userId, "ip", ip));
 *   StructuredLogger.error("Database query failed", e);
 */
public final class StructuredLogger {

    // LOG LEVEL ENUM
    public enum Level {
        DEBUG(10), INFO(20), WARN(30), ERROR(40);

        private final int numericValue;

        Level(int numericValue) {
            this.numericValue = numericValue;
        }

        public boolean isAtLeast(Level other) {
            return this.numericValue >= other.numericValue;
        }
    }

    private StructuredLogger() {
        // Prevent object creation
    }

    /**
     * Log at DEBUG level (for development/debugging).
     */
    public static void debug(String message) {
        log(Level.DEBUG, message, (Throwable) null);
    }

    /**
     * Log at DEBUG level with structured data.
     */
    public static void debug(String message, Map<String, Object> data) {
        log(Level.DEBUG, message, data);
    }

    /**
     * Log at INFO level (general operational messages).
     */
    public static void info(String message) {
        log(Level.INFO, message, (Throwable) null);
    }

    /**
     * Log at INFO level with structured data.
     */
    public static void info(String message, Map<String, Object> data) {
        log(Level.INFO, message, data);
    }

    /**
     * Log at WARN level (potential issues).
     */
    public static void warn(String message) {
        log(Level.WARN, message, (Throwable) null);
    }

    /**
     * Log at WARN level with structured data.
     */
    public static void warn(String message, Map<String, Object> data) {
        log(Level.WARN, message, data);
    }

    /**
     * Log at ERROR level (errors requiring attention).
     */
    public static void error(String message) {
        log(Level.ERROR, message, (Throwable) null);
    }

    /**
     * Log at ERROR level with thrown exception.
     */
    public static void error(String message, Throwable throwable) {
        log(Level.ERROR, message, throwable);
    }

    /**
     * Log at ERROR level with structured data.
     */
    public static void error(String message, Map<String, Object> data) {
        log(Level.ERROR, message, data);
    }

    /**
     * Log at ERROR level with exception and structured data.
     */
    public static void error(String message, Throwable throwable, Map<String, Object> data) {
        log(Level.ERROR, message, throwable, data);
    }

    /**
     * Internal logging implementation.
     * For production, integrate this with a framework like SLF4J + Logback.
     * For now, we use simple formatting with fallback to System.err.
     */
    private static void log(
            Level level,
            String message,
            Throwable throwable
    ) {
        if (!level.isAtLeast(getMinLevel())) {
            return; // Below minimum log level
        }

        String timestamp = DateTimeFormatter.ISO_INSTANT.format(Instant.now());
        String levelStr = level.name();
        String formattedMessage;

        // In production, log to proper logging framework
        // For now, use structured JSON format when data exists
        if (throwable != null) {
            formattedMessage = String.format("[%s] %s: %s - %s",
                timestamp, levelStr, message, throwable.getMessage());
            System.err.println(formattedMessage);
            throwable.printStackTrace(System.err);
        } else {
            formattedMessage = String.format("[%s] %s: %s",
                timestamp, levelStr, message);
            System.err.println(formattedMessage);
        }
    }

    /**
     * Internal logging implementation with structured data.
     */
    private static void log(
            Level level,
            String message,
            Map<String, Object> data
    ) {
        if (!level.isAtLeast(getMinLevel())) {
            return;
        }

        String timestamp = DateTimeFormatter.ISO_INSTANT.format(Instant.now());
        String levelStr = level.name();

        // Build structured log entry
        StringBuilder logBuilder = new StringBuilder();
        logBuilder.append(String.format("[%s] %s: %s", timestamp, levelStr, message));

        if (data != null && !data.isEmpty()) {
            logBuilder.append(" | Data: ");
            data.forEach((key, value) -> {
                if (logBuilder.length() > 0) {
                    logBuilder.append(", ");
                }
                logBuilder.append(key).append("=").append(value);
            });
        }

        System.err.println(logBuilder.toString());
    }

    /**
     * Internal logging implementation with exception and data.
     */
    private static void log(
            Level level,
            String message,
            Throwable throwable,
            Map<String, Object> data
    ) {
        if (!level.isAtLeast(getMinLevel())) {
            return;
        }

        String timestamp = DateTimeFormatter.ISO_INSTANT.format(Instant.now());
        String levelStr = level.name();

        // Build structured log entry with data
        StringBuilder logBuilder = new StringBuilder();
        logBuilder.append(String.format("[%s] %s: %s", timestamp, levelStr, message));

        if (data != null && !data.isEmpty()) {
            logBuilder.append(" | Data: ");
            data.forEach((key, value) -> {
                if (logBuilder.length() > 0) {
                    logBuilder.append(", ");
                }
                logBuilder.append(key).append("=").append(value);
            });
        }

        System.err.println(logBuilder.toString());

        if (throwable != null) {
            throwable.printStackTrace(System.err);
        }
    }

    /**
     * Get minimum log level (controlled by MIN_LOG_LEVEL environment variable).
     * Accepts: TRACE, DEBUG, INFO, WARN, ERROR
     * Default: INFO
     */
    private static Level getMinLevel() {
        try {
            String levelStr = System.getenv("MIN_LOG_LEVEL");
            if (levelStr != null && !levelStr.isBlank()) {
                return Level.valueOf(levelStr.toUpperCase());
            }
        } catch (IllegalArgumentException e) {
            // Invalid level, use default
        }
        return Level.INFO;
    }
}
