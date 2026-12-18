package com.cropdisease.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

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
        new ThreadPoolExecutor(4, 4, 0L, TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(1000),
            r -> {
                Thread thread = new Thread(r, "audit-log-worker");
                thread.setDaemon(true);
                return thread;
            },
            new ThreadPoolExecutor.CallerRunsPolicy());

    /**
     * Concurrent counter to track number of pending operations.
     */
    private static final AtomicInteger pendingOperations = new AtomicInteger(0);

    /** Number of entries added since the last retention pass. */
    private static final AtomicInteger entriesSinceArchive = new AtomicInteger(0);

    private static final Pattern TIMESTAMP_FIELD = Pattern.compile(
        "\"timestamp\":\"([^\"]+)\""
    );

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
        // SECURITY: read the request fields on the request thread. The
        // container may recycle the request object as soon as the response is
        // sent, before the async worker runs.
        long resolvedUserId = -1L;
        String resolvedIp = "unknown";
        String resolvedUserAgent = "";
        try {
            resolvedUserId = getUserIdFromRequest(request);
            resolvedIp = request != null ? request.getRemoteAddr() : "unknown";
            resolvedUserAgent = truncateString(
                request != null ? request.getHeader("User-Agent") : null, 255);
        } catch (RuntimeException e) {
            // Never let audit metadata collection break the caller's action.
        }

        final long userId = resolvedUserId;
        final String ipAddress = resolvedIp;
        final String userAgent = resolvedUserAgent;

        // A fixed-size queue with CallerRunsPolicy keeps memory bounded and
        // still writes the entry instead of silently dropping it.
        pendingOperations.incrementAndGet();

        auditExecutor.submit(() -> {
            try {
                logInternal(userId, ipAddress, userAgent,
                    action, resourceType, resourceId, details);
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
            long userId,
            String ipAddress,
            String userAgent,
            String action,
            String resourceType,
            Long resourceId,
            String details
    ) {
        try {
            long reportOrResourceId = resourceId != null ? resourceId : -1L;

            String timestamp = DateTimeFormatter.ISO_INSTANT.format(Instant.now());
            String detailedDetails = escapeJson(details);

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
            Files.write(logFile, (jsonLine + "\n").getBytes(StandardCharsets.UTF_8),
                StandardOpenOption.CREATE,
                StandardOpenOption.APPEND);

            // Run retention cleanup every 1000 entries instead of on every
            // write, so the log file is not re-read on each request.
            if (entriesSinceArchive.incrementAndGet() >= 1000) {
                entriesSinceArchive.set(0);
                archiveOldLogs();
            }

        } catch (IOException | RuntimeException e) {
            // SECURITY: Audit logs are critical for compliance.
            // Log the exception and continue to prevent business disruption,
            // but include detailed error info for forensic analysis.
            String errorMsg = String.format(
                "Critical audit log failure: path=%s, error=%s",
                auditLogPath(),
                e.getMessage()
            );
            StructuredLogger.error(errorMsg, e);
            // For production systems, consider sending alerts or dropping logs to a
            // dead letter queue for manual review if this happens repeatedly.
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

        // If no session, try the authenticated principal.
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
        StringBuilder escaped = new StringBuilder(input.length() + 16);
        for (int i = 0; i < input.length(); i++) {
            char c = input.charAt(i);
            switch (c) {
                case '\\' -> escaped.append("\\\\");
                case '"' -> escaped.append("\\\"");
                case '\n' -> escaped.append("\\n");
                case '\r' -> escaped.append("\\r");
                case '\t' -> escaped.append("\\t");
                default -> {
                    if (c < 0x20) {
                        escaped.append(String.format("\\u%04x", (int) c));
                    } else {
                        escaped.append(c);
                    }
                }
            }
        }
        return escaped.toString();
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
            Path logFile = Paths.get(auditLogPath());
            if (!Files.exists(logFile)) {
                return;
            }

            Instant cutoffDate = Instant.now().minusSeconds(RETENTION_DAYS * 24L * 60L * 60L);
            List<String> kept = new ArrayList<>();
            boolean removed = false;

            for (String line : Files.readAllLines(logFile, StandardCharsets.UTF_8)) {
                if (line.isBlank()) {
                    continue;
                }

                Instant timestamp = timestampOf(line);

                if (timestamp != null && timestamp.isBefore(cutoffDate)) {
                    removed = true;
                } else {
                    kept.add(line);
                }
            }

            if (!removed) {
                return;
            }

            Path temp = logFile.resolveSibling(logFile.getFileName() + ".tmp");
            Files.write(temp, kept, StandardCharsets.UTF_8);

            try {
                Files.move(temp, logFile,
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
            } catch (IOException e) {
                Files.move(temp, logFile, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (Exception e) {
            StructuredLogger.error("Could not archive old audit logs", e);
        }
    }

    private static Instant timestampOf(String line) {
        Matcher matcher = TIMESTAMP_FIELD.matcher(line);
        if (!matcher.find()) {
            return null;
        }
        try {
            return Instant.parse(matcher.group(1));
        } catch (RuntimeException e) {
            return null;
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
