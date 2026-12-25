package com.cropdisease.service;

import java.io.IOException;
import java.io.InputStream;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Validates uploaded files and media content.
 * Separates file validation concerns from servlet logic.
 */
public final class FileUploadService {

    private FileUploadService() {
        // Prevent instantiation
    }

    /**
     * Validates that a filename is safe:
     * - Contains only allowed characters
     * - Does not contain path separators
     * - Is not empty
     * - Does not exceed 255 characters
     */
    public static void validateFilename(String filename)
            throws IllegalArgumentException {

        if (filename == null || filename.isBlank()) {
            throw new IllegalArgumentException("Filename cannot be empty.");
        }

        if (filename.length() > 255) {
            throw new IllegalArgumentException(
                "Filename exceeds maximum length of 255 characters."
            );
        }

        // Block any path separators (windows \ and linux /)
        if (ILLEGAL_FILENAME_PATTERNS.matcher(filename).matches()) {
            throw new IllegalArgumentException(
                "Filename cannot contain path separators."
            );
        }

        // Block characters that could be used for path traversal or command injection
        if (!SAFE_FILENAME.matcher(filename).matches()) {
            throw new IllegalArgumentException(
                "Filename contains invalid characters. " +
                "Allowed characters: letters, numbers, underscore, hyphen, dot."
            );
        }
    }

    /**
     * Validates the size of a media file against its type.
     */
    public static void validateSize(long fileSize, boolean isVideo)
            throws IllegalArgumentException {

        long maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

        if (fileSize == 0) {
            throw new IllegalArgumentException("File cannot be empty.");
        }

        if (fileSize > maxSize) {
            throw new IllegalArgumentException(
                isVideo
                    ? "Maximum video size is " + formatSize(maxSize)
                    : "Maximum photo size is " + formatSize(maxSize)
            );
        }
    }

    /**
     * Detects the MIME type from file header bytes.
     * Returns null if the file type is not supported.
     */
    public static String detectMimeType(byte[] data) {
        if (data == null || data.length < 12) {
            return null;
        }

        if (startsWith(data, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }

        if (startsWith(data, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "image/png";
        }

        if (isWebp(data)) {
            return "image/webp";
        }

        if (startsWith(data, 0x1A, 0x45, 0xDF, 0xA3)) {
            return "video/webm";
        }

        if (containsFtyp(data)) {
            return isQuickTime(data) ? "video/quicktime" : "video/mp4";
        }

        if (startsWith(data, 0x47, 0x49, 0x46)) {
            return "image/gif";
        }

        return null;
    }

    /**
     * Refines the MIME type by normalizing common aliases.
     */
    public static String normalizeContentType(String contentType) {
        if (contentType == null) {
            return null;
        }

        contentType = contentType
            .split(";", 2)[0]
            .trim()
            .toLowerCase(Locale.ROOT);

        // Some Android browsers and cameras report these aliases.
        if ("image/jpg".equals(contentType) || "image/pjpeg".equals(contentType)) {
            return "image/jpeg";
        }

        return contentType;
    }

    /**
     * Validates that the content type matches the detected file type.
     */
    public static void validateContentType(
            String declaredContentType,
            String actualContentType) throws IllegalArgumentException {

        if (declaredContentType == null || actualContentType == null) {
            throw new IllegalArgumentException("Invalid content type.");
        }

        if (actualContentType.equals(declaredContentType)) {
            return;
        }

        // Browsers often send a type based on the file extension, not the
        // real bytes (for example a PNG name on a JPEG, or a generic
        // application/octet-stream). Accept any mismatch within the same
        // media family; the stored type always comes from the detected bytes.
        boolean declaredImage = declaredContentType.startsWith("image/");
        boolean declaredVideo = declaredContentType.startsWith("video/");
        boolean actualImage = actualContentType.startsWith("image/");
        boolean actualVideo = actualContentType.startsWith("video/");

        if ((declaredImage && actualImage) || (declaredVideo && actualVideo)) {
            return;
        }

        if (!declaredImage && !declaredVideo && (actualImage || actualVideo)) {
            // Unknown or generic declared type (for example
            // application/octet-stream): trust the detected media type.
            return;
        }

        throw new IllegalArgumentException(
            "Declared content type does not match actual file content."
        );
    }

    /**
     * Reads all bytes from an input stream.
     * Stream is always closed by the caller.
     */
    public static byte[] readAllBytes(InputStream in) throws IOException {
        return in.readAllBytes();
    }

    // --------------------------------------------------------
    // Private helper methods
    // --------------------------------------------------------

    private static final Pattern ILLEGAL_FILENAME_PATTERNS =
        Pattern.compile(".*[\\\\/].*");

    private static final Pattern SAFE_FILENAME = Pattern.compile(
        "^[a-zA-Z0-9._-]+$"
    );

    private static final long MAX_IMAGE_SIZE = 25L * 1024L * 1024L;
    private static final long MAX_VIDEO_SIZE = 25L * 1024L * 1024L;

    private static boolean startsWith(byte[] data, int... signature) {
        if (data == null || data.length < signature.length) {
            return false;
        }

        for (int i = 0; i < signature.length; i++) {
            if ((data[i] & 0xFF) != signature[i]) {
                return false;
            }
        }

        return true;
    }

    private static boolean isWebp(byte[] data) {
        return data != null &&
            data.length >= 12 &&
            data[0] == 'R' &&
            data[1] == 'I' &&
            data[2] == 'F' &&
            data[3] == 'F' &&
            data[8] == 'W' &&
            data[9] == 'E' &&
            data[10] == 'B' &&
            data[11] == 'P'; // WEBP
    }

    private static boolean isQuickTime(byte[] data) {
        return data != null &&
            data.length >= 12 &&
            data[4] == 'f' && data[5] == 't' &&
            data[6] == 'y' && data[7] == 'p' &&
            data[8] == 'q' && data[9] == 't'; // ftyp qt (QuickTime)
    }

    private static boolean containsFtyp(byte[] data) {
        if (data == null || data.length < 12) {
            return false;
        }

        int lastStart = Math.min(data.length - 4, 64);

        for (int i = 4; i <= lastStart; i++) {
            if (data[i] == 'f' &&
                data[i + 1] == 't' &&
                data[i + 2] == 'y' &&
                data[i + 3] == 'p') {
                return true;
            }
        }

        return false;
    }

    private static String formatSize(long bytes) {
        String[] units = {"B", "KB", "MB", "GB"};
        int unitIndex = 0;

        double size = bytes;

        while (size >= 1024 && unitIndex < units.length - 1) {
            size /= 1024;
            unitIndex++;
        }

        return String.format(Locale.ROOT, "%.2f %s", size, units[unitIndex]);
    }
}
