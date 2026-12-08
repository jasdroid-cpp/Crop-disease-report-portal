
package com.cropdisease.servlet;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.cropdisease.config.DatabaseConfig;
import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.Part;

@WebServlet(urlPatterns = {
    "/api/reports/*",
    "/api/expert-responses"
})

@MultipartConfig(
    fileSizeThreshold = 1024 * 1024,
    maxFileSize = 25L * 1024 * 1024,
    maxRequestSize = 27L * 1024 * 1024
)

public class ReportServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    private final Gson gson = new Gson();

    private static final long MAX_IMAGE_SIZE = 5L * 1024 * 1024;
    private static final long MAX_VIDEO_SIZE = 25L * 1024 * 1024;

    // ==========================================
    // DATABASE CONNECTION
    // ==========================================

    private Connection getConnection() throws SQLException {
        return DatabaseConfig.getConnection();
    }

    // ==========================================
    // CORS
    // ==========================================

    private void setCorsHeaders(
        HttpServletRequest request,
        HttpServletResponse response
    ) {

        String origin = request.getHeader("Origin");

        if ("http://localhost:5173".equals(origin)) {

            response.setHeader(
                "Access-Control-Allow-Origin",
                origin
            );

            response.setHeader("Vary", "Origin");

            response.setHeader(
                "Access-Control-Allow-Credentials",
                "true"
            );

            response.setHeader(
                "Access-Control-Allow-Methods",
                "GET, POST, PATCH, OPTIONS"
            );

            response.setHeader(
                "Access-Control-Allow-Headers",
                "Content-Type"
            );
        }
    }

    @Override
    protected void doOptions(
        HttpServletRequest request,
        HttpServletResponse response
    ) {

        setCorsHeaders(request, response);

        response.setStatus(
            HttpServletResponse.SC_NO_CONTENT
        );
    }

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    private Long getLoggedInUserId(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        HttpSession session = request.getSession(false);

        if (session == null) {

            sendJson(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Please log in first."
            );

            return null;
        }

        Object sessionUserId = session.getAttribute("userId");

        if (sessionUserId == null) {

            sendJson(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Your login session has expired."
            );

            return null;
        }

        String value = String.valueOf(sessionUserId);

        if (!value.matches("[0-9]{1,18}")) {

            sendJson(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Invalid login session."
            );

            return null;
        }

        return Long.valueOf(value);
    }

    private long parseReportId(String value) {

        if (value == null || !value.matches("[0-9]{1,18}")) {
            throw new IllegalArgumentException("Invalid report ID.");
        }

        return Long.parseLong(value);
    }

    // ==========================================
    // GET REQUESTS
    // ==========================================

    @Override
    protected void doGet(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        setCorsHeaders(request, response);

        Long userId = getLoggedInUserId(request, response);

        if (userId == null) {
            return;
        }

        try {

            // Expert functionality is currently disabled.
            if ("/api/expert-responses".equals(
                request.getServletPath()
            )) {

                sendJson(
                    response,
                    HttpServletResponse.SC_OK,
                    new ArrayList<>()
                );

                return;
            }

            String path = request.getPathInfo();

            if (path == null || "/".equals(path)) {

                getUserReports(userId, response);
                return;
            }

            Matcher matcher = Pattern.compile(
                "^/([0-9]{1,18})/photo$"
            ).matcher(path);

            if (matcher.matches()) {

                getReportMedia(
                    parseReportId(matcher.group(1)),
                    userId,
                    response
                );

                return;
            }

            sendJson(
                response,
                HttpServletResponse.SC_NOT_FOUND,
                false,
                "Report endpoint not found."
            );

        } catch (IllegalArgumentException e) {

            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );

        } catch (SQLException e) {

            log("Error retrieving crop reports.", e);

            sendJson(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "Could not retrieve reports."
            );
        }
    }

    // ==========================================
    // POST REQUESTS
    // ==========================================

    @Override
    protected void doPost(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws ServletException, IOException {

        setCorsHeaders(request, response);

        request.setCharacterEncoding("UTF-8");

        Long userId = getLoggedInUserId(request, response);

        if (userId == null) {
            return;
        }

        String path = request.getPathInfo();

        try {

            // CREATE REPORT
            if (path == null || "/".equals(path)) {

                createReport(request, response, userId);
                return;
            }

            // UPLOAD PHOTO OR VIDEO
            Matcher matcher = Pattern.compile(
                "^/([0-9]{1,18})/photo$"
            ).matcher(path);

            if (matcher.matches()) {

                uploadReportMedia(
                    request,
                    response,
                    parseReportId(matcher.group(1)),
                    userId
                );

                return;
            }

            sendJson(
                response,
                HttpServletResponse.SC_NOT_FOUND,
                false,
                "Report endpoint not found."
            );

        } catch (IllegalArgumentException e) {

            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );

        } catch (IllegalStateException e) {

            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                "Uploaded file exceeds the permitted request size."
            );

        } catch (ServletException e) {

            log("Media upload request error.", e);

            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                "Could not process uploaded media."
            );

        } catch (SQLException e) {

            log("Database error saving crop report.", e);

            sendJson(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "A database error occurred."
            );
        }
    }

    // ==========================================
    // PATCH REPORT STATUS
    // ==========================================

    @Override
    protected void doPatch(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        setCorsHeaders(request, response);

        Long userId = getLoggedInUserId(request, response);

        if (userId == null) {
            return;
        }

        try {

            String path = request.getPathInfo();

            Matcher matcher = Pattern.compile(
                "^/([0-9]{1,18})/status$"
            ).matcher(path == null ? "" : path);

            if (!matcher.matches()) {

                sendJson(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "Invalid report status endpoint."
                );

                return;
            }

            long reportId = parseReportId(matcher.group(1));

            JsonObject body = readJsonBody(request);

            String status = getString(body, "status");

            if (!"resolved".equals(status)) {

                sendJson(
                    response,
                    HttpServletResponse.SC_BAD_REQUEST,
                    false,
                    "Only the resolved status is permitted."
                );

                return;
            }

            String sql =
                "UPDATE crop_reports " +
                "SET status = ? " +
                "WHERE report_id = ? " +
                "AND user_id = ? " +
                "AND status = 'answered'";

            try (
                Connection connection = getConnection();
                PreparedStatement statement =
                    connection.prepareStatement(sql)
            ) {

                statement.setString(1, "resolved");
                statement.setLong(2, reportId);
                statement.setLong(3, userId);

                int updated = statement.executeUpdate();

                if (updated == 0) {

                    sendJson(
                        response,
                        HttpServletResponse.SC_CONFLICT,
                        false,
                        "Report not found or cannot be resolved yet."
                    );

                    return;
                }
            }

            sendJson(
                response,
                HttpServletResponse.SC_OK,
                true,
                "Report marked as resolved."
            );

        } catch (IllegalArgumentException e) {

            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );

        } catch (SQLException e) {

            log("Error updating report status.", e);

            sendJson(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "Could not update report status."
            );
        }
    }

    // ==========================================
    // JSON HELPERS
    // ==========================================

    private JsonObject readJsonBody(
        HttpServletRequest request
    ) throws IOException {

        try {

            JsonElement element = JsonParser.parseReader(
                request.getReader()
            );

            if (element == null || !element.isJsonObject()) {

                throw new IllegalArgumentException(
                    "A valid JSON object is required."
                );
            }

            return element.getAsJsonObject();

        } catch (com.google.gson.JsonParseException e) {

            throw new IllegalArgumentException(
                "Invalid JSON request."
            );
        }
    }

    private String getString(
        JsonObject json,
        String key
    ) {

        JsonElement element = json.get(key);

        if (element == null || element.isJsonNull()) {
            return null;
        }

        return element.getAsString();
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private String limit(String value, int maximum) {

        String result = clean(value);

        return result.length() > maximum
            ? result.substring(0, maximum)
            : result;
    }

    // ==========================================
    // CREATE REPORT
    // POST /api/reports
    // ==========================================

    private void createReport(
        HttpServletRequest request,
        HttpServletResponse response,
        Long userId
    ) throws IOException, SQLException {

        JsonObject body = readJsonBody(request);

        String cropName = limit(
            getString(body, "crop_name"),
            120
        );

        String description = clean(
            getString(body, "description")
        );

        String district = limit(
            getString(body, "district"),
            120
        );

        String state = limit(
            getString(body, "state"),
            120
        );

        if (cropName.isEmpty()) {
            throw new IllegalArgumentException(
                "Crop name is required."
            );
        }

        if (description.length() < 10) {
            throw new IllegalArgumentException(
                "Description must contain at least 10 characters."
            );
        }

        if (district.isEmpty() || state.isEmpty()) {
            throw new IllegalArgumentException(
                "District and state are required."
            );
        }

        String title = limit(
            getString(body, "title"),
            160
        );

        if (title.isEmpty()) {
            title = "Problem in " + cropName;
        }

        String reportCode =
            "KM-" +
            LocalDate.now().toString().replace("-", "") +
            "-" +
            UUID.randomUUID()
                .toString()
                .substring(0, 8)
                .toUpperCase();

        String sql =
            "INSERT INTO crop_reports (" +
            "report_code, user_id, title, crop_name, " +
            "crop_variety, growth_stage, sowing_date, " +
            "affected_area, description, problem_started, " +
            "previous_treatments, observations, village, " +
            "district, state, gps_location, status" +
            ") VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)";

        try (
            Connection connection = getConnection();
            PreparedStatement statement =
                connection.prepareStatement(
                    sql,
                    Statement.RETURN_GENERATED_KEYS
                )
        ) {

            statement.setString(1, reportCode);
            statement.setLong(2, userId);
            statement.setString(3, title);
            statement.setString(4, cropName);

            statement.setString(
                5,
                limit(getString(body, "crop_variety"), 120)
            );

            statement.setString(
                6,
                limit(getString(body, "growth_stage"), 100)
            );

            String sowingDate = clean(
                getString(body, "sowing_date")
            );

            if (sowingDate.isEmpty()) {

                statement.setNull(7, java.sql.Types.DATE);

            } else {

                try {

                    statement.setDate(
                        7,
                        Date.valueOf(
                            LocalDate.parse(sowingDate)
                        )
                    );

                } catch (DateTimeParseException e) {

                    throw new IllegalArgumentException(
                        "Invalid sowing date."
                    );
                }
            }

            statement.setString(
                8,
                limit(getString(body, "affected_area"), 100)
            );

            statement.setString(9, description);

            statement.setString(
                10,
                limit(getString(body, "problem_started"), 120)
            );

            statement.setString(
                11,
                clean(getString(body, "previous_treatments"))
            );

            statement.setString(
                12,
                clean(getString(body, "observations"))
            );

            statement.setString(
                13,
                limit(getString(body, "village"), 120)
            );

            statement.setString(14, district);
            statement.setString(15, state);

            statement.setString(
                16,
                limit(getString(body, "gps_location"), 255)
            );

            statement.setString(17, "submitted");

            statement.executeUpdate();

            long reportId;

            try (ResultSet keys = statement.getGeneratedKeys()) {

                if (!keys.next()) {
                    throw new SQLException(
                        "Report ID was not returned by the database."
                    );
                }

                reportId = keys.getLong(1);
            }

            Map<String, Object> result =
                new LinkedHashMap<>();

            result.put("success", true);
            result.put("id", String.valueOf(reportId));
            result.put("report_code", reportCode);
            result.put("status", "submitted");

            sendJson(
                response,
                HttpServletResponse.SC_CREATED,
                result
            );
        }
    }

    // ==========================================
    // GET USER REPORTS
    // GET /api/reports
    // ==========================================

    private void getUserReports(
        Long userId,
        HttpServletResponse response
    ) throws SQLException, IOException {

        String sql =
            "SELECT report_id, report_code, title, crop_name, " +
            "crop_variety, growth_stage, sowing_date, " +
            "affected_area, description, problem_started, " +
            "previous_treatments, observations, village, " +
            "district, state, gps_location, status, created_at, " +
            "photo_data IS NOT NULL AS has_media, " +
            "photo_content_type " +
            "FROM crop_reports " +
            "WHERE user_id = ? " +
            "ORDER BY created_at DESC";

        List<Map<String, Object>> reports =
            new ArrayList<>();

        try (
            Connection connection = getConnection();
            PreparedStatement statement =
                connection.prepareStatement(sql)
        ) {

            statement.setLong(1, userId);

            try (ResultSet rs = statement.executeQuery()) {

                while (rs.next()) {

                    Map<String, Object> report =
                        new LinkedHashMap<>();

                    String id = String.valueOf(
                        rs.getLong("report_id")
                    );

                    report.put("id", id);
                    report.put("user_id", String.valueOf(userId));

                    report.put(
                        "report_code",
                        rs.getString("report_code")
                    );

                    report.put("title", rs.getString("title"));

                    report.put(
                        "crop_name",
                        rs.getString("crop_name")
                    );

                    report.put(
                        "crop_variety",
                        rs.getString("crop_variety")
                    );

                    report.put(
                        "growth_stage",
                        rs.getString("growth_stage")
                    );

                    Date date = rs.getDate("sowing_date");

                    report.put(
                        "sowing_date",
                        date == null ? null : date.toString()
                    );

                    report.put(
                        "affected_area",
                        rs.getString("affected_area")
                    );

                    report.put(
                        "description",
                        rs.getString("description")
                    );

                    report.put(
                        "problem_started",
                        rs.getString("problem_started")
                    );

                    report.put(
                        "previous_treatments",
                        rs.getString("previous_treatments")
                    );

                    report.put(
                        "observations",
                        rs.getString("observations")
                    );

                    report.put("village", rs.getString("village"));
                    report.put("district", rs.getString("district"));
                    report.put("state", rs.getString("state"));

                    report.put(
                        "gps_location",
                        rs.getString("gps_location")
                    );

                    report.put(
                        "status",
                        rs.getString("status")
                    );

                    Timestamp timestamp =
                        rs.getTimestamp("created_at");

                    report.put(
                        "created_at",
                        timestamp == null
                            ? null
                            : timestamp.toInstant().toString()
                    );

                    boolean hasMedia =
                        rs.getBoolean("has_media");

                    report.put(
                        "photo_url",
                        hasMedia
                            ? "/reports/" + id + "/photo"
                            : null
                    );

                    report.put(
                        "photo_content_type",
                        rs.getString("photo_content_type")
                    );

                    reports.add(report);
                }
            }
        }

        sendJson(
            response,
            HttpServletResponse.SC_OK,
            reports
        );
    }

    // ==========================================
    // UPLOAD PHOTO OR VIDEO
    // POST /api/reports/{id}/photo
    // ==========================================

    private void uploadReportMedia(
        HttpServletRequest request,
        HttpServletResponse response,
        long reportId,
        Long userId
    ) throws ServletException, IOException, SQLException {

        Part part = request.getPart("photo");

        if (part == null || part.getSize() == 0) {
            throw new IllegalArgumentException(
                "Please select a photo or video."
            );
        }

        String contentType = part.getContentType();
        String submittedName = part.getSubmittedFileName();

        if (contentType == null || submittedName == null) {
            throw new IllegalArgumentException(
                "Invalid uploaded media."
            );
        }

        contentType = contentType.toLowerCase();

        String filename = submittedName.replace("\\", "/");

        filename = filename.substring(
            filename.lastIndexOf('/') + 1
        );

        String lowerFilename = filename.toLowerCase();

        boolean isImage =
            "image/jpeg".equals(contentType) ||
            "image/png".equals(contentType);

        boolean isVideo =
            "video/mp4".equals(contentType) ||
            "video/webm".equals(contentType) ||
            "video/quicktime".equals(contentType);

        if (!isImage && !isVideo) {
            throw new IllegalArgumentException(
                "Only JPG, PNG, MP4, WebM and MOV are supported."
            );
        }

        long maximumSize =
            isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

        if (part.getSize() > maximumSize) {
            throw new IllegalArgumentException(
                isVideo
                    ? "Maximum video size is 25 MB."
                    : "Maximum photo size is 5 MB."
            );
        }

        byte[] mediaData;

        try (InputStream input = part.getInputStream()) {
            mediaData = input.readAllBytes();
        }

        if (!validateMedia(
            contentType,
            lowerFilename,
            mediaData
        )) {
            throw new IllegalArgumentException(
                "File contents do not match the selected file type."
            );
        }

        String sql =
            "UPDATE crop_reports " +
            "SET photo_data = ?, " +
            "photo_content_type = ?, " +
            "photo_filename = ? " +
            "WHERE report_id = ? AND user_id = ?";

        try (
            Connection connection = getConnection();
            PreparedStatement statement =
                connection.prepareStatement(sql)
        ) {

            statement.setBytes(1, mediaData);
            statement.setString(2, contentType);
            statement.setString(3, filename);
            statement.setLong(4, reportId);
            statement.setLong(5, userId);

            int updated = statement.executeUpdate();

            if (updated == 0) {
                sendJson(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "Report not found or you cannot upload media to this report."
                );
                return;
            }
        }

        sendJson(
            response,
            HttpServletResponse.SC_OK,
            true,
            "Photo or video uploaded successfully."
        );
    }

    // ==========================================
    // FILE SIGNATURE VALIDATION
    // ==========================================

    private boolean validateMedia(
        String type,
        String filename,
        byte[] data
    ) {

        if ("image/jpeg".equals(type)) {
            return (
                filename.endsWith(".jpg") ||
                filename.endsWith(".jpeg")
            ) && startsWith(data, 0xFF, 0xD8, 0xFF);
        }

        if ("image/png".equals(type)) {
            return filename.endsWith(".png") &&
                startsWith(data, 0x89, 0x50, 0x4E, 0x47);
        }

        if ("video/mp4".equals(type)) {
            return filename.endsWith(".mp4") &&
                containsFtyp(data);
        }

        if ("video/quicktime".equals(type)) {
            return filename.endsWith(".mov") &&
                containsFtyp(data);
        }

        if ("video/webm".equals(type)) {
            return filename.endsWith(".webm") &&
                startsWith(data, 0x1A, 0x45, 0xDF, 0xA3);
        }

        return false;
    }

    private boolean startsWith(
        byte[] data,
        int... signature
    ) {

        if (data.length < signature.length) {
            return false;
        }

        for (int i = 0; i < signature.length; i++) {

            if ((data[i] & 0xFF) != signature[i]) {
                return false;
            }
        }

        return true;
    }

    private boolean containsFtyp(byte[] data) {

        return data.length >= 8 &&
            data[4] == 'f' &&
            data[5] == 't' &&
            data[6] == 'y' &&
            data[7] == 'p';
    }

    // ==========================================
    // RETRIEVE PHOTO OR VIDEO
    // GET /api/reports/{id}/photo
    // ==========================================

    private void getReportMedia(
        long reportId,
        Long userId,
        HttpServletResponse response
    ) throws SQLException, IOException {

        String sql =
            "SELECT photo_data, photo_content_type " +
            "FROM crop_reports " +
            "WHERE report_id = ? AND user_id = ?";

        try (
            Connection connection = getConnection();
            PreparedStatement statement =
                connection.prepareStatement(sql)
        ) {

            statement.setLong(1, reportId);
            statement.setLong(2, userId);

            try (ResultSet rs = statement.executeQuery()) {

                if (!rs.next()) {
                    sendJson(
                        response,
                        HttpServletResponse.SC_NOT_FOUND,
                        false,
                        "Media not found."
                    );
                    return;
                }

                byte[] media = rs.getBytes("photo_data");
                String contentType =
                    rs.getString("photo_content_type");

                if (media == null || contentType == null) {
                    sendJson(
                        response,
                        HttpServletResponse.SC_NOT_FOUND,
                        false,
                        "No media is attached to this report."
                    );
                    return;
                }

                response.setContentType(contentType);
                response.setContentLength(media.length);

                response.setHeader(
                    "Content-Disposition",
                    "inline; filename=\"report-media\""
                );

                response.setHeader(
                    "X-Content-Type-Options",
                    "nosniff"
                );

                response.setHeader(
                    "Cache-Control",
                    "private, no-store"
                );

                response.setStatus(
                    HttpServletResponse.SC_OK
                );

                response.getOutputStream().write(media);
            }
        }
    }

    // ==========================================
    // JSON RESPONSE
    // ==========================================

    private void sendJson(
        HttpServletResponse response,
        int status,
        Object data
    ) throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setStatus(status);

        response.getWriter().write(
            gson.toJson(data)
        );
    }

    private void sendJson(
        HttpServletResponse response,
        int status,
        boolean success,
        String message
    ) throws IOException {

        Map<String, Object> result =
            new LinkedHashMap<>();

        result.put("success", success);
        result.put("message", message);

        sendJson(response, status, result);
    }
}
