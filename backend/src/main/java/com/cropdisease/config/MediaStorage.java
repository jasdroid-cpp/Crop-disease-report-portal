package com.cropdisease.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import jakarta.servlet.ServletContext;

/**
 * Crop photos and videos are kept as files on disk, not rows in MySQL.
 *
 * Rows inside `crop_reports` made the table and its backups grow by up to
 * 25 MB per report. A file name is stored in `crop_reports.photo_filename`
 * instead, and the report only holds the type and that name.
 *
 * Directory order:
 *   1. MEDIA_DIR environment variable
 *   2. MEDIA_DIR JVM system property
 *   3. <Tomcat base>/media/crop-disease-backend
 *   4. ./media/crop-disease-backend (no Tomcat base, e.g. when run from an IDE)
 *
 * Old reports still hold the image bytes in `photo_data`. ReportServlet reads
 * those rows from the database as before, so no migration is needed. New
 * uploads set `photo_data` to NULL and use this class.
 */
public final class MediaStorage {

    // Only the names this class generates can be read or deleted.
    private static final Pattern SAFE_NAME = Pattern.compile(
        "^[0-9a-f]{32}\\.(jpg|jpeg|png|webp|gif|mp4|webm|mov)$"
    );

    private static final Path DIRECTORY = resolveDirectory();

    private MediaStorage() {
        // Prevent object creation
    }

    public static Path directory() {
        return DIRECTORY;
    }

    private static Path resolveDirectory() {

        String configured = System.getenv("MEDIA_DIR");

        if (configured == null || configured.isBlank()) {
            configured = System.getProperty("MEDIA_DIR");
        }

        Path path;

        if (configured != null && !configured.isBlank()) {
            path = Paths.get(configured.trim());
        } else {
            String catalinaBase = System.getProperty("catalina.base");

            path = catalinaBase != null && !catalinaBase.isBlank()
                ? Paths.get(catalinaBase, "media", "crop-disease-backend")
                : Paths.get("media", "crop-disease-backend");
        }

        try {
            Files.createDirectories(path);
        } catch (IOException e) {
            throw new IllegalStateException(
                "Could not create the media directory " + path + ": " + e.getMessage(), e
            );
        }

        return path;
    }

    /**
     * Write the file and return its generated name. The name is random, so two
     * uploads can never overwrite each other, and it has no path parts.
     */
    public static String save(byte[] data, String contentType) throws IOException {

        if (data == null || data.length == 0) {
            throw new IllegalArgumentException("The uploaded file is empty.");
        }

        String name = UUID.randomUUID().toString().replace("-", "")
            + extensionFor(contentType);

        Files.write(DIRECTORY.resolve(name), data);

        return name;
    }

    public static boolean exists(String name) {

        if (!isSafeName(name)) {
            return false;
        }

        return Files.isRegularFile(DIRECTORY.resolve(name));
    }

    public static byte[] read(String name) throws IOException {

        if (!isSafeName(name)) {
            throw new IllegalArgumentException("Invalid media name.");
        }

        Path file = DIRECTORY.resolve(name);

        if (!Files.isRegularFile(file)) {
            throw new java.io.FileNotFoundException("Media file is missing: " + name);
        }

        return Files.readAllBytes(file);
    }

    /** Best effort: a missing file is not an error. */
    public static void delete(String name) {

        if (!isSafeName(name)) {
            return;
        }

        try {
            Files.deleteIfExists(DIRECTORY.resolve(name));
        } catch (IOException e) {
            // The database row is already gone; a leftover file is harmless.
        }
    }

    public static boolean isSafeName(String name) {

        if (name == null || name.isBlank()) {
            return false;
        }

        return SAFE_NAME.matcher(name.toLowerCase(Locale.ROOT)).matches();
    }

    public static String extensionFor(String contentType) {

        String type = contentType == null
            ? ""
            : contentType.toLowerCase(Locale.ROOT);

        return switch (type) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            case "video/mp4" -> ".mp4";
            case "video/webm" -> ".webm";
            case "video/quicktime" -> ".mov";
            default -> ".jpg";
        };
    }

    /** Log the directory once at startup so a wrong path is easy to see. */
    public static void logDirectory(ServletContext context) {

        if (context != null) {
            context.log("Crop media directory: " + DIRECTORY);
        }
    }
}
