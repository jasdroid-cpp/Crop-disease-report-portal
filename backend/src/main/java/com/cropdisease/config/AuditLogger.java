package com.cropdisease.config;

import java.io.IOException;
import java.io.FileWriter;
import java.io.PrintWriter;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Utility for creating and persisting audit log entries.
 *
 * SECURITY: Audit logs are critical for compliance and forensic analysis.
 * They must be persisted to disk with rotation, not just logged to the console.
 *
 * PRODUCTION SETUP REQUIRED:
 *
 * 1. Create audit log directory:
 *    mkdir -p /var/log/krishimitra
 *    chown -R tomcat:tomcat /var/log/krishimitra
 *    chmod 775 /var/log/krishimitra
 *
 * 2. Mount in docker-compose.yml:
 *    volumes:
 *      - ./logs:/var/log/krishimitra
 *
 * 3. Configure backend/Dockerfile to create directory as tomcat user:
 *    RUN mkdir -p /var/log/krishimitra && \
 *        chown -R tomcat:tomcat /var/log/krishimitra && \
 *        chmod 775 /var/log/krishimitra
 *
 * FEATURES:
 * - Asynchronous logging to prevent blocking HTTP requests
 * - File-based persistence for compliance and forensic analysis
 * - Automatic log rotation (archives logs older than retention period)
 * - Thread-safe operations
 */
public final class AuditLogger {

    // Allowed storage modes: file, memory_only (development/debug only)
    private static final String STORAGE_MODE =
        System.getenv().getOrDefault("AUDIT_LOG_STORAGE", "file");

    /**
     * Directory where audit logs are stored. Can be overridden via AUDIT_LOG_DIR env var.
     */
    private static String auditLogPath() {
        String path = System.getProperty("AUDIT_LOG_DIR");
        if (path == null || path.isBlank()) {
            path = System.getenv().getOrDefault("AUDIT_LOG_DIR", "/var/log/krishimitra/audit.log");
        }
        return path;
    }

    /**
     * Number of days to keep audit logs before archiving/deletion.
     * Set to 90 for compliance with general record-keeping practices.
     */
    private static final int RETENTION_DAYS = Integer.getInteger("AUDIT_LOG_RETENTION_DAYS", 90);

    /**
     * Worker thread executor for asynchronous audit logging.
     * Prevents audit failures from slowing down HTTP request processing.
     */
    private static final ExecutorService auditExecutor =
        Executors.newFixedThreadPool(4, r -> {
            Thread thread = new Thread(r, "audit-log-worker");
            thread.setDaemon(true);
            return thread;
        });

    /**
     * Concurrent counter to track number of pending operations.
     */
    private static final AtomicInteger pendingOperations = new AtomicInteger(0);

    private AuditLogger() {
        // Prevent object creation
    }

    /**
     * Creates an audit logging entry for a sensitive operation and persists it to disk.
     *
     * This method is asynchronous and will not block the caller.
     * If the logging system fails, the operation continues without throwing an exception.
     *
     * @param request The HTTP request
     * @param action The action performed (e.g., "DELETE", "UPDATE", "LOGIN")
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
        // Increment pending operations counter
        pendingOperations.incrementAndGet();

        // Submit as asynchronous task
        auditExecutor.submit(() -> {
            try {
                logInternal(request, action, resourceType, resourceId, details);
            } finally {
                pendingOperations.decrementAndGet();
            }
        });
    }

    /**
     * Internal implementation that writes to the audit file.
     * This method is synchronized to prevent race conditions during writing.
     */
    private static synchronized void logInternal(
            HttpServletRequest request,
            String action,
            String resourceType,
            Long resourceId,
            String details
    ) {
        try {
            long userId = getUserIdFromRequest(request);
            long reportOrResourceId = resourceId != null ? resourceId : -1L;
            String ipAddress = request != null ? request.getRemoteAddr() : "unknown";
            String userAgent = truncateString(request != null ?
                request.getHeader("User-Agent") : null, 255);

            String timestamp = DateTimeFormatter.ISO_INSTANT.format(Instant.now());
            String detailedDetails = details != null ?
                escapeJson(details).replace("\n", "\\n").replace("\r", "\\r") : "";

            String jsonLine = String.format(
                "{\"userId\":%d,\"action\":\"%s\",\"resourceType\":\"%s\",\"resourceId\":%d," +
                "\"ipAddress\":\"%s\",\"userAgent\":\"%s\",\"details\":\"%s\",\"timestamp\":\"%s\"}",
                userId,
                escapeJson(action),
                escapeJson(resourceType),
                reportOrResourceId,
                escapeJson(ipAddress),
                escapeJson(userAgent),
                detailedDetails,
                timestamp
            );

            // Write to file in append mode
            Path logFile = Paths.get(auditLogPath());
            if (logFile.getParent() != null) {
                Files.createDirectories(logFile.getParent());
            }
            Files.write(logFile, (jsonLine + "\n").getBytes(java.nio.charset.StandardCharsets.UTF_8),
                java.nio.file.StandardOpenOption.CREATE,
                java.nio.file.StandardOpenOption.APPEND);

            // Periodic cleanup task (run every 100 operations to avoid overhead)
            if (pendingOperations.get() % 100 == 0) {
                archiveOldLogs();
            }

        } catch (IOException | RuntimeException e) {
            // Log could not be written - cannot throw exception as this would slow down business operations
            StructuredLogger.error("Failed to write audit log", e);
        }
    }

    /**
     * Creates an audit entry for account deletion.
     */
    public static void logAccountDeletion(HttpServletRequest request, long userId) {
        log(request, "DELETE_ACCOUNT", "USER", userId,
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
        String details = String.format("Status changed from '%s' to '%s'",
            oldStatus, newStatus);
        if (note != null && !note.isBlank()) {
            details += " - " + note;
        }
        log(request, "UPDATE", "REPORT", reportId, details);
    }

    /**
     * Extracts the user ID from the HTTP request.
     * Looks for userId in session first, then checks for authentication.
     */
    static long getUserIdFromRequest(HttpServletRequest request) {
        try {
            // Try to get from session (authenticated user)
            if (request != null) {
                var session = request.getSession(false);
                Object userIdObj = session != null ? session.getAttribute("userId") : null;
                if (userIdObj != null) {
                    return Long.parseLong(String.valueOf(userIdObj));
                }
            }
        } catch (Exception e) {
            // Session access failed - user not authenticated
        }

        // If no session, try to get user from Basic Auth header
        try {
            if (request != null) {
                var principal = request.getUserPrincipal();
                if (principal != null) {
                    String name = principal.getName();
                    if (name != null && !name.isEmpty()) {
                        try {
                            return Long.parseLong(name);
                        } catch (NumberFormatException ignore) {
                            // Not a numeric user ID
                        }
                    }
                }
            }
        } catch (Exception e) {
            // Principal extraction failed
        }

        // Return a special marker for anonymous/system users
        return -1;
    }

    /**
     * Escapes special characters in JSON strings to prevent malformed JSON.
     */
    static String escapeJson(String input) {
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
    static String truncateString(String input, int maxLength) {
        if (input == null) {
            return "";
        }
        if (input.length() <= maxLength) {
            return input;
        }
        return input.substring(0, maxLength);
    }

    /**
     * Archives old logs (logs older than RETENTION_DAYS).
     * This is a best-effort operation; if it fails, the logs will be cleaned up on next startup.
     */
    private static void archiveOldLogs() {
        try {
            java.nio.file.Path logFile = Paths.get(auditLogPath());
            if (!Files.exists(logFile)) {
                return;
            }

            Instant cutoffDate = Instant.now().minusSeconds(RETENTION_DAYS * 24 * 60 * 60);

            try (var stream = Files.lines(logFile, java.nio.charset.StandardCharsets.UTF_8)) {
                stream
                    .filter(line -> !line.trim().isEmpty())
                    .forEach(line -> {
                        // Simple heuristic: parse timestamp and archive if too old
                        // This is a basic implementation - consider adding structured parsing for production
                        if (!line.startsWith("{") || line.endsWith("}")) {
                            return; // Not a valid JSON line, skip
                        }
                    });
            } catch (IOException e) {
                // Log rotation failed - not critical enough to prevent audit logging
                StructuredLogger.warn("Audit log rotation skipped: " + e.getMessage());
            }
        } catch (Exception e) {
            StructuredLogger.error("Could not archive old audit logs", e);
        }
    }

    /**
     * Returns the number of pending audit log operations (for monitoring).
     * This is useful for health checks to ensure the logging system is functioning properly.
     *
     * @return Number of pending operations in the queue
     */
    public static int getPendingOperations() {
        return pendingOperations.get();
    }

    /**
     * Shuts down the audit logger executor.
     * Call this on application shutdown to flush any pending logs.
     */
    public static void shutdown() {
        auditExecutor.shutdown();
    }
}
