package com.cropdisease.config;

import java.security.Principal;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Utility for creating audit log entries.
 * Logs sensitive operations for security and compliance.
 */
public final class AuditLogger {

    private AuditLogger() {
        // Prevent instantiation
    }

    private static final DateTimeFormatter TIMESTAMP_FORMATTER =
        DateTimeFormatter.ISO_INSTANT;

    /**
     * Creates an audit logging entry for a sensitive operation.
     *
     * @param request The HTTP request
     * @param action The action performed (e.g., "UPDATE", "DELETE")
     * @param resourceType The type of resource (e.g., "USER", "REPORT")
     * @param resourceId The ID of the resource
     * @param details Additional details about the action
     */
    public static void log(
            HttpServletRequest request,
            String action,
            String resourceType,
            Long resourceId,
            String details
    ) {
        try {
            long userId = getUserIdFromRequest(request);
            String ipAddress = request.getRemoteAddr();
            String userAgent = truncateString(request.getHeader("User-Agent"), 255);

            String auditJson = String.format(
                "{\"userId\":%d,\"action\":\"%s\",\"resourceType\":\"%s\"," +
                "\"resourceId\":%d,\"ipAddress\":\"%s\",\"userAgent\":\"%s\"," +
                "\"details\":\"%s\",\"timestamp\":\"%s\"}",
                userId,
                escapeJson(action),
                escapeJson(resourceType),
                resourceId,
                escapeJson(ipAddress),
                escapeJson(userAgent),
                escapeJson(details),
                TIMESTAMP_FORMATTER.format(Instant.now())
            );

            // In production, this would log to a file or database
            // For now, we use System.err with a "AUDIT:" prefix
            System.err.println("[AUDIT] " + auditJson);

        } catch (Exception e) {
            // Log the error but don't throw to prevent audit failure from causing service outages
            System.err.println("[AUDIT-ERROR] Failed to log audit entry: " + e.getMessage());
        }
    }

    /**
     * Creates an audit entry for account deletion.
     */
    public static void logAccountDeletion(HttpServletRequest request, long userId) {
        log(request, "DELETE", "USER", userId,
            "User account and all associated reports were permanently deleted");
    }

    /**
     * Creates an audit entry for report status change.
     */
    public static void logReportStatusChange(
            HttpServletRequest request,
            Long reporterId,
            long reportId,
            String oldStatus,
            String newStatus,
            String note
    ) {
        log(request, "UPDATE", "REPORT", reportId,
            String.format("Status changed from '%s' to '%s'%s",
                oldStatus, newStatus,
                note == null ? "" : " - " + note)
        );
    }

    /**
     * Extracts the user ID from the HTTP request.
     * Looks for userId in session first, then checks for authentication.
     */
    private static long getUserIdFromRequest(HttpServletRequest request) {
        try {
            // Try to get from session (authenticated user)
            Object userIdObj = request.getSession(false).getAttribute("userId");
            if (userIdObj != null) {
                return Long.parseLong(String.valueOf(userIdObj));
            }
        } catch (Exception e) {
            // Session test failed
        }

        // If no session, try to get user from Basic Auth header
        Principal principal = request.getUserPrincipal();
        if (principal != null) {
            // For Basic Auth, the principal name might contain the user ID
            String name = principal.getName();
            if (name != null && !name.isEmpty()) {
                try {
                    return Long.parseLong(name);
                } catch (NumberFormatException e) {
                    // Not a numeric user ID
                }
            }
        }

        // Return a special marker for anonymous users
        return -1; // Represents "system" or "anonymous"
    }

    /**
     * Escapes special characters in JSON strings.
     */
    private static String escapeJson(String input) {
        if (input == null) {
            return "";
        }
        return input.replace("\\", "\\\\")
                   .replace("\"", "\\\"")
                   .replace("\n", "\\n")
                   .replace("\r", "\\r")
                   .replace("\t", "\\t");
    }

    /**
     * Truncates a string to a maximum length.
     */
    private static String truncateString(String input, int maxLength) {
        if (input == null) {
            return "";
        }
        if (input.length() <= maxLength) {
            return input;
        }
        return input.substring(0, maxLength);
    }

    /**
     * Generates a unique request ID for tracking.
     */
    public static String generateRequestId() {
        return UUID.randomUUID().toString();
    }
}
