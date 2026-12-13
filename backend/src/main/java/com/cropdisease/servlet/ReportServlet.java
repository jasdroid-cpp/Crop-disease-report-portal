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
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import com.cropdisease.config.CorsConfig;
import com.cropdisease.config.CsrfGuard;
import com.cropdisease.config.DatabaseConfig;
import com.cropdisease.config.MediaStorage;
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

@WebServlet(urlPatterns = "/api/reports/*")
@MultipartConfig(
    fileSizeThreshold = 1024 * 1024,
    maxFileSize = 25L * 1024 * 1024,
    maxRequestSize = 27L * 1024 * 1024
)
public class ReportServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    private final Gson gson = new Gson();

    // Phone cameras commonly produce photos well above 5 MB, so photos and
    // videos share the same request-level limit.
    private static final long MAX_IMAGE_SIZE = 25L * 1024 * 1024;
    private static final long MAX_VIDEO_SIZE = 25L * 1024 * 1024;

    private static final int DEFAULT_PAGE_SIZE = 50;
    private static final int MAX_PAGE_SIZE = 100;

    private static final Pattern MEDIA_PATH =
        Pattern.compile("^/([0-9]{1,18})/photo$");

    private static final Pattern REPORT_PATH =
        Pattern.compile("^/([0-9]{1,18})$");

    private static final Pattern REPORT_STATUS_PATH =
        Pattern.compile("^/([0-9]{1,18})/status$");

    // ============================================================
    // DATABASE
    // ============================================================

    private Connection getConnection() throws SQLException {
        return DatabaseConfig.getConnection();
    }

    @Override
    public void init() {
        // Photos and videos live on disk (see MediaStorage).
        MediaStorage.logDirectory(getServletContext());
        ensureDiagnosisTable();
    }

    // ============================================================
    // INSTANT DIAGNOSIS TABLE
    // The solution that was shown when the report was uploaded is
    // stored next to the report, so every device shows the same one.
    // CREATE TABLE IF NOT EXISTS keeps older databases working without
    // a manual migration.
    // ============================================================

    private void ensureDiagnosisTable() {

        String sql =
            "CREATE TABLE IF NOT EXISTS report_diagnoses (" +
            "report_id bigint NOT NULL," +
            "diagnosis_json longtext NOT NULL," +
            "created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP," +
            "PRIMARY KEY (report_id)," +
            "CONSTRAINT report_diagnoses_report_fk FOREIGN KEY (report_id) " +
            "REFERENCES crop_reports (report_id) ON DELETE CASCADE" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

        try (
            Connection connection = getConnection();
            Statement statement = connection.createStatement()
        ) {
            statement.executeUpdate(sql);
        } catch (SQLException e) {
            log("Could not prepare the report diagnosis table.", e);
        }
    }

    // ============================================================
    // SAVE THE INSTANT DIAGNOSIS OF A REPORT
    // ============================================================

    private void saveDiagnosis(
        Connection connection,
        long reportId,
        String json
    ) throws SQLException {

        String sql =
            "INSERT INTO report_diagnoses (report_id, diagnosis_json) " +
            "VALUES (?, ?) " +
            "ON DUPLICATE KEY UPDATE diagnosis_json = VALUES(diagnosis_json)";

        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            statement.setLong(1, reportId);
            statement.setString(2, json);
            statement.executeUpdate();
        }
    }

    // ============================================================
    // ADD THE STORED DIAGNOSIS TO REPORT OBJECTS
    // ============================================================

    private void attachDiagnoses(
        Connection connection,
        List<Map<String, Object>> reports
    ) throws SQLException {

        if (reports.isEmpty()) {
            return;
        }

        StringBuilder placeholders = new StringBuilder();

        for (int i = 0; i < reports.size(); i++) {
            if (i > 0) {
                placeholders.append(',');
            }
            placeholders.append('?');
        }

        String sql =
            "SELECT report_id, diagnosis_json FROM report_diagnoses " +
            "WHERE report_id IN (" + placeholders + ")";

        try (PreparedStatement statement = connection.prepareStatement(sql)) {
            for (int i = 0; i < reports.size(); i++) {
                statement.setLong(
                    i + 1,
                    Long.parseLong(String.valueOf(reports.get(i).get("id")))
                );
            }

            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) {
                    String json = rs.getString("diagnosis_json");

                    if (json == null || json.isBlank()) {
                        continue;
                    }

                    JsonElement stored;
                    try {
                        stored = JsonParser.parseString(json);
                    } catch (RuntimeException e) {
                        // A damaged row must not break the report list.
                        continue;
                    }

                    String id = String.valueOf(rs.getLong("report_id"));

                    for (Map<String, Object> report : reports) {
                        if (id.equals(String.valueOf(report.get("id")))) {
                            report.put("diagnosis", stored);
                            break;
                        }
                    }
                }
            }
        }
    }

    // ============================================================
    // HTTP METHOD DISPATCH
    // HttpServlet does not define doPatch(), so PATCH is dispatched
    // explicitly here. All other methods use the normal servlet flow.
    // ============================================================

    @Override
    protected void service(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws ServletException, IOException {

        if ("PATCH".equalsIgnoreCase(request.getMethod())) {
            doPatch(request, response);
            return;
        }

        super.service(request, response);
    }

    // ============================================================
    // CORS
    // The allowed origins live in CorsConfig, so every servlet agrees.
    // ============================================================

    private Set<String> getAllowedOrigins() {
        return CorsConfig.allowedOrigins();
    }

    private void setCorsHeaders(
        HttpServletRequest request,
        HttpServletResponse response
    ) {

        String origin = request.getHeader("Origin");

        if (origin != null && getAllowedOrigins().contains(origin.trim().toLowerCase())) {
            response.setHeader("Access-Control-Allow-Origin", origin);
            response.setHeader("Vary", "Origin");
            response.setHeader("Access-Control-Allow-Credentials", "true");
            response.setHeader(
                "Access-Control-Allow-Methods",
                "GET, POST, PATCH, DELETE, OPTIONS"
            );
            response.setHeader(
                "Access-Control-Allow-Headers",
                "Content-Type, Accept, X-Requested-With"
            );
            response.setHeader("Access-Control-Max-Age", "600");
        }
    }

    @Override
    protected void doOptions(
        HttpServletRequest request,
        HttpServletResponse response
    ) {
        setCorsHeaders(request, response);
        response.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    // ============================================================
    // AUTHENTICATION
    // Session attribute expected: userId
    // ============================================================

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

        try {
            long id = Long.parseLong(value);
            if (id <= 0) {
                throw new NumberFormatException("User ID must be positive.");
            }
            return id;
        } catch (NumberFormatException e) {
            sendJson(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Invalid login session."
            );
            return null;
        }
    }

    private long parseReportId(String value) {

        if (value == null || !value.matches("[0-9]{1,18}")) {
            throw new IllegalArgumentException("Invalid report ID.");
        }

        try {
            long id = Long.parseLong(value);
            if (id <= 0) {
                throw new IllegalArgumentException("Invalid report ID.");
            }
            return id;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid report ID.");
        }
    }

    // ============================================================
    // GET
    // GET /api/reports
    // GET /api/reports/{id}
    // GET /api/reports/{id}/photo
    // ============================================================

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
            String path = request.getPathInfo();

            if (path == null || path.isEmpty() || "/".equals(path)) {
                getUserReports(request, userId, response);
                return;
            }

            Matcher mediaMatcher = MEDIA_PATH.matcher(path);
            if (mediaMatcher.matches()) {
                getReportMedia(
                    request,
                    parseReportId(mediaMatcher.group(1)),
                    userId,
                    response
                );
                return;
            }

            Matcher reportMatcher = REPORT_PATH.matcher(path);
            if (reportMatcher.matches()) {
                getSingleReport(
                    request,
                    parseReportId(reportMatcher.group(1)),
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

    // ============================================================
    // POST
    // POST /api/reports
    // POST /api/reports/{id}/photo
    // ============================================================

    @Override
    protected void doPost(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws ServletException, IOException {

        setCorsHeaders(request, response);
        request.setCharacterEncoding("UTF-8");

        if (!CsrfGuard.isTrusted(request)) {
            sendJson(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                false,
                "Request blocked: unexpected origin."
            );
            return;
        }

        Long userId = getLoggedInUserId(request, response);
        if (userId == null) {
            return;
        }

        String path = request.getPathInfo();

        try {
            if (path == null || path.isEmpty() || "/".equals(path)) {
                createReport(request, response, userId);
                return;
            }

            Matcher matcher = MEDIA_PATH.matcher(path);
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
            log("Uploaded request exceeded the configured size limit.", e);
            sendJson(
                response,
                HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE,
                false,
                "Uploaded file exceeds the permitted request size."
            );
        } catch (ServletException e) {
            log("Media upload request error.", e);
            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                "Could not process uploaded media. Check that the request uses multipart/form-data and the file field is named 'photo'."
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

    // ============================================================
    // DELETE
    // DELETE /api/reports/{id}
    // ============================================================

    @Override
    protected void doDelete(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        setCorsHeaders(request, response);

        if (!CsrfGuard.isTrusted(request)) {
            sendJson(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                false,
                "Request blocked: unexpected origin."
            );
            return;
        }

        Long userId = getLoggedInUserId(request, response);
        if (userId == null) {
            return;
        }

        try {
            String path = request.getPathInfo();
            Matcher matcher = REPORT_PATH.matcher(path == null ? "" : path);

            if (!matcher.matches()) {
                sendJson(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "Invalid report delete endpoint."
                );
                return;
            }

            long reportId = parseReportId(matcher.group(1));
            boolean deleted = deleteUserReport(reportId, userId);

            if (!deleted) {
                sendJson(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "Report not found or you cannot delete this report."
                );
                return;
            }

            sendJson(
                response,
                HttpServletResponse.SC_OK,
                true,
                "Report deleted successfully."
            );

        } catch (IllegalArgumentException e) {
            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );
        } catch (SQLException e) {
            log("Error deleting crop report.", e);
            sendJson(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "Could not delete the report."
            );
        }
    }

    private boolean deleteUserReport(
        long reportId,
        long userId
    ) throws SQLException {

        try (Connection connection = getConnection()) {
            connection.setAutoCommit(false);

            try {
                boolean owned;

                try (PreparedStatement statement = connection.prepareStatement(
                    "SELECT report_id FROM crop_reports " +
                    "WHERE report_id = ? AND user_id = ? FOR UPDATE"
                )) {
                    statement.setLong(1, reportId);
                    statement.setLong(2, userId);

                    try (ResultSet rs = statement.executeQuery()) {
                        owned = rs.next();
                    }
                }

                if (!owned) {
                    connection.rollback();
                    return false;
                }

                // Remember the file on disk (if any) so it is removed after
                // the row is gone.
                String storedName = null;

                try (PreparedStatement statement = connection.prepareStatement(
                    "SELECT photo_filename FROM crop_reports " +
                    "WHERE report_id = ? AND user_id = ? AND photo_data IS NULL"
                )) {
                    statement.setLong(1, reportId);
                    statement.setLong(2, userId);

                    try (ResultSet rs = statement.executeQuery()) {
                        if (rs.next()) {
                            storedName = rs.getString("photo_filename");
                        }
                    }
                }

                // Status history does not cascade, so it must go before the
                // report row. Support installations that have the legacy
                // expert_responses table too.
                for (String sql : new String[] {
                    "DELETE FROM report_status_history WHERE report_id = ?",
                    "DELETE FROM expert_responses WHERE report_id = ?"
                }) {
                    try (PreparedStatement statement = connection.prepareStatement(sql)) {
                        statement.setLong(1, reportId);
                        statement.executeUpdate();
                    } catch (SQLException e) {
                        if (!isMissingTable(e)) {
                            throw e;
                        }
                    }
                }

                int deleted;
                try (PreparedStatement statement = connection.prepareStatement(
                    "DELETE FROM crop_reports WHERE report_id = ? AND user_id = ?"
                )) {
                    statement.setLong(1, reportId);
                    statement.setLong(2, userId);
                    deleted = statement.executeUpdate();
                }

                if (deleted == 0) {
                    connection.rollback();
                    return false;
                }

                connection.commit();

                if (storedName != null) {
                    MediaStorage.delete(storedName);
                }

                return true;

            } catch (SQLException | RuntimeException e) {
                connection.rollback();
                throw e;
            }
        }
    }

    private boolean isMissingTable(SQLException exception) {

        SQLException current = exception;
        while (current != null) {
            if ("42S02".equals(current.getSQLState()) ||
                current.getErrorCode() == 1146) {
                return true;
            }
            current = current.getNextException();
        }
        return false;
    }

    // ============================================================
    // PATCH
    // PATCH /api/reports/{id}/status
    // ============================================================

    protected void doPatch(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        setCorsHeaders(request, response);
        request.setCharacterEncoding("UTF-8");

        if (!CsrfGuard.isTrusted(request)) {
            sendJson(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                false,
                "Request blocked: unexpected origin."
            );
            return;
        }

        Long userId = getLoggedInUserId(request, response);
        if (userId == null) {
            return;
        }

        try {
            String path = request.getPathInfo();
            Matcher matcher = REPORT_STATUS_PATH.matcher(path == null ? "" : path);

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

            if (!"resolved".equalsIgnoreCase(clean(status))) {
                sendJson(
                    response,
                    HttpServletResponse.SC_BAD_REQUEST,
                    false,
                    "Only the resolved status is permitted."
                );
                return;
            }

            String sql =
                "UPDATE crop_reports SET status = ? " +
                "WHERE report_id = ? AND user_id = ?";

            try (Connection connection = getConnection()) {
                int updated;

                try (PreparedStatement statement = connection.prepareStatement(sql)) {
                    statement.setString(1, "resolved");
                    statement.setLong(2, reportId);
                    statement.setLong(3, userId);
                    updated = statement.executeUpdate();
                }

                if (updated == 0) {
                    try (PreparedStatement statement = connection.prepareStatement(
                        "SELECT status FROM crop_reports " +
                        "WHERE report_id = ? AND user_id = ?"
                    )) {
                        statement.setLong(1, reportId);
                        statement.setLong(2, userId);

                        try (ResultSet rs = statement.executeQuery()) {
                            if (!rs.next()) {
                                sendJson(
                                    response,
                                    HttpServletResponse.SC_NOT_FOUND,
                                    false,
                                    "Report not found."
                                );
                                return;
                            }

                            if (!"resolved".equalsIgnoreCase(rs.getString("status"))) {
                                sendJson(
                                    response,
                                    HttpServletResponse.SC_CONFLICT,
                                    false,
                                    "Could not update report status."
                                );
                                return;
                            }
                        }
                    }
                }

                // Record status change in history
                try (PreparedStatement hist = connection.prepareStatement(
                    "INSERT INTO report_status_history (report_id, changed_by, old_status, new_status, note, changed_at) " +
                    "VALUES (?, ?, (SELECT status FROM crop_reports WHERE report_id = ? AND user_id = ?), ?, ?, ?)"
                )) {
                    hist.setLong(1, reportId);
                    hist.setLong(2, userId);
                    hist.setLong(3, reportId);
                    hist.setLong(4, userId);
                    hist.setString(5, "resolved");
                    hist.setString(6, null);
                    hist.setTimestamp(7, new java.sql.Timestamp(System.currentTimeMillis()));
                    hist.executeUpdate();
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

    // ============================================================
    // JSON HELPERS
    // ============================================================

    private JsonObject readJsonBody(
        HttpServletRequest request
    ) throws IOException {

        try {
            JsonElement element = JsonParser.parseReader(request.getReader());

            if (element == null || !element.isJsonObject()) {
                throw new IllegalArgumentException(
                    "A valid JSON object is required."
                );
            }

            return element.getAsJsonObject();

        } catch (com.google.gson.JsonParseException e) {
            throw new IllegalArgumentException("Invalid JSON request.");
        }
    }

    private String getString(JsonObject json, String key) {

        JsonElement element = json.get(key);

        if (element == null || element.isJsonNull()) {
            return null;
        }

        if (!element.isJsonPrimitive()) {
            throw new IllegalArgumentException(
                "Invalid value for field: " + key
            );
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

    private int getIntegerParameter(
        HttpServletRequest request,
        String name,
        int defaultValue,
        int maximum
    ) {

        String value = request.getParameter(name);

        if (value == null || value.isBlank()) {
            return defaultValue;
        }

        try {
            int number = Integer.parseInt(value);
            if (number < 0 || number > maximum) {
                throw new IllegalArgumentException(
                    "Invalid " + name + " parameter."
                );
            }
            return number;
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(
                "Invalid " + name + " parameter."
            );
        }
    }

    // ============================================================
    // CREATE REPORT
    // POST /api/reports
    // ============================================================

    private void createReport(
        HttpServletRequest request,
        HttpServletResponse response,
        Long userId
    ) throws IOException, SQLException {

        JsonObject body = readJsonBody(request);

        String cropName = limit(getString(body, "crop_name"), 120);
        String description = limit(getString(body, "description"), 5000);
        String village = limit(getString(body, "village"), 120);
        String district = limit(getString(body, "district"), 120);
        String state = limit(getString(body, "state"), 120);

        if (cropName.isEmpty()) {
            throw new IllegalArgumentException("Crop name is required.");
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

        String title = limit(getString(body, "title"), 160);
        if (title.isEmpty()) {
            title = "Problem in " + cropName;
        }

        String reportCode =
            "KM-" +
            LocalDate.now().toString().replace("-", "") +
            "-" +
            UUID.randomUUID().toString().substring(0, 8)
                .toUpperCase(Locale.ROOT);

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
            PreparedStatement statement = connection.prepareStatement(
                sql,
                Statement.RETURN_GENERATED_KEYS
            )
        ) {
            statement.setString(1, reportCode);
            statement.setLong(2, userId);
            statement.setString(3, title);
            statement.setString(4, cropName);
            statement.setString(5, limit(getString(body, "crop_variety"), 120));
            statement.setString(6, limit(getString(body, "growth_stage"), 100));

            String sowingDate = clean(getString(body, "sowing_date"));
            if (sowingDate.isEmpty()) {
                statement.setNull(7, java.sql.Types.DATE);
            } else {
                try {
                    statement.setDate(7, Date.valueOf(LocalDate.parse(sowingDate)));
                } catch (DateTimeParseException e) {
                    throw new IllegalArgumentException("Invalid sowing date.");
                }
            }

            statement.setString(8, limit(getString(body, "affected_area"), 100));
            statement.setString(9, description);
            statement.setString(10, limit(getString(body, "problem_started"), 120));
            statement.setString(11, limit(getString(body, "previous_treatments"), 4000));
            statement.setString(12, limit(getString(body, "observations"), 4000));
            statement.setString(13, village);
            statement.setString(14, district);
            statement.setString(15, state);
            statement.setString(16, limit(getString(body, "gps_location"), 255));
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

            // Keep the solution that was shown on the upload screen.
            JsonElement diagnosis = body.get("diagnosis");
            if (diagnosis != null && diagnosis.isJsonObject()) {
                saveDiagnosis(connection, reportId, gson.toJson(diagnosis));
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("success", true);
            result.put("id", String.valueOf(reportId));
            result.put("report_code", reportCode);
            result.put("status", "submitted");
            result.put("message", "Report submitted successfully.");

            sendJson(response, HttpServletResponse.SC_CREATED, result);
        }
    }

    // ============================================================
    // GET USER REPORTS
    // ============================================================

    private void getUserReports(
        HttpServletRequest request,
        Long userId,
        HttpServletResponse response
    ) throws SQLException, IOException {

        int pageSize = getIntegerParameter(
            request,
            "limit",
            DEFAULT_PAGE_SIZE,
            MAX_PAGE_SIZE
        );

        if (pageSize == 0) {
            throw new IllegalArgumentException(
                "The limit parameter must be at least 1."
            );
        }

        int offset = getIntegerParameter(
            request,
            "offset",
            0,
            Integer.MAX_VALUE
        );

        String sql =
            "SELECT report_id, report_code, title, crop_name, " +
            "crop_variety, growth_stage, sowing_date, " +
            "affected_area, description, problem_started, " +
            "previous_treatments, observations, village, " +
            "district, state, gps_location, status, created_at, " +
            "(photo_data IS NOT NULL OR photo_filename IS NOT NULL) " +
            "AS has_media, " +
            "photo_content_type " +
            "FROM crop_reports WHERE user_id = ? " +
            "ORDER BY created_at DESC, report_id DESC " +
            "LIMIT ? OFFSET ?";

        List<Map<String, Object>> reports = new ArrayList<>();

        try (
            Connection connection = getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setLong(1, userId);
            statement.setInt(2, pageSize);
            statement.setInt(3, offset);

            try (ResultSet rs = statement.executeQuery()) {
                while (rs.next()) {
                    reports.add(
                        mapReport(rs, userId, request.getContextPath())
                    );
                }
            }

            attachDiagnoses(connection, reports);
        }

        sendJson(response, HttpServletResponse.SC_OK, reports);
    }

    // ============================================================
    // GET SINGLE REPORT
    // ============================================================

    private void getSingleReport(
        HttpServletRequest request,
        long reportId,
        long userId,
        HttpServletResponse response
    ) throws SQLException, IOException {

        String sql =
            "SELECT report_id, report_code, title, crop_name, " +
            "crop_variety, growth_stage, sowing_date, " +
            "affected_area, description, problem_started, " +
            "previous_treatments, observations, village, " +
            "district, state, gps_location, status, created_at, " +
            "(photo_data IS NOT NULL OR photo_filename IS NOT NULL) " +
            "AS has_media, " +
            "photo_content_type " +
            "FROM crop_reports WHERE report_id = ? AND user_id = ?";

        try (
            Connection connection = getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            statement.setLong(1, reportId);
            statement.setLong(2, userId);

            Map<String, Object> report = null;

            try (ResultSet rs = statement.executeQuery()) {
                if (!rs.next()) {
                    sendJson(
                        response,
                        HttpServletResponse.SC_NOT_FOUND,
                        false,
                        "Report not found."
                    );
                    return;
                }

                report = mapReport(
                    rs,
                    userId,
                    request.getContextPath()
                );
            }

            // The result set must be closed before the next query runs.
            attachDiagnoses(connection, List.of(report));

            sendJson(response, HttpServletResponse.SC_OK, report);
        }
    }

    // ============================================================
    // COMMON REPORT MAPPER
    // ============================================================

    private Map<String, Object> mapReport(
        ResultSet rs,
        Long userId,
        String contextPath
    ) throws SQLException {

        Map<String, Object> report = new LinkedHashMap<>();
        String id = String.valueOf(rs.getLong("report_id"));

        report.put("id", id);
        report.put("user_id", String.valueOf(userId));
        report.put("report_code", rs.getString("report_code"));
        report.put("title", rs.getString("title"));
        report.put("crop_name", rs.getString("crop_name"));
        report.put("crop_variety", rs.getString("crop_variety"));
        report.put("growth_stage", rs.getString("growth_stage"));

        Date date = rs.getDate("sowing_date");
        report.put("sowing_date", date == null ? null : date.toString());

        report.put("affected_area", rs.getString("affected_area"));
        report.put("description", rs.getString("description"));
        report.put("problem_started", rs.getString("problem_started"));
        report.put("previous_treatments", rs.getString("previous_treatments"));
        report.put("observations", rs.getString("observations"));
        report.put("village", rs.getString("village"));
        report.put("district", rs.getString("district"));
        report.put("state", rs.getString("state"));
        report.put("gps_location", rs.getString("gps_location"));
        report.put("status", rs.getString("status"));

        Timestamp timestamp = rs.getTimestamp("created_at");
        report.put(
            "created_at",
            timestamp == null ? null : timestamp.toInstant().toString()
        );

        boolean hasMedia = rs.getBoolean("has_media");
        String mediaType = rs.getString("photo_content_type");
        String mediaUrl = hasMedia
            ? contextPath + "/api/reports/" + id + "/photo"
            : null;

        report.put("has_media", hasMedia);
        // Keep the existing frontend field and the generic media fields.
        report.put("photo_url", mediaUrl);
        report.put("media_url", mediaUrl);
        report.put("photo_content_type", mediaType);
        report.put("media_content_type", mediaType);

        return report;
    }

    // ============================================================
    // UPLOAD PHOTO OR VIDEO
    // POST /api/reports/{id}/photo
    // Frontend multipart field name must be: photo
    // ============================================================

    private void uploadReportMedia(
        HttpServletRequest request,
        HttpServletResponse response,
        long reportId,
        Long userId
    ) throws ServletException, IOException, SQLException {

        Part part = request.getPart("photo");

        if (part == null || part.getSize() == 0) {
            throw new IllegalArgumentException(
                "Please select a photo or video. The multipart field must be named 'photo'."
            );
        }

        String contentType = part.getContentType();
        String submittedName = part.getSubmittedFileName();

        if (contentType == null ||
            submittedName == null ||
            submittedName.isBlank()) {
            throw new IllegalArgumentException("Invalid uploaded media.");
        }

        contentType = contentType
            .split(";", 2)[0]
            .trim()
            .toLowerCase(Locale.ROOT);

        // Some Android browsers and cameras report these aliases.
        if ("image/jpg".equals(contentType) ||
            "image/pjpeg".equals(contentType)) {
            contentType = "image/jpeg";
        }

        // Remove any client-supplied directory path from the filename.
        String filename = submittedName.replace('\\', '/');
        filename = filename.substring(filename.lastIndexOf('/') + 1);
        filename = filename.replaceAll("[\\r\\n\\x00]", "_");

        if (filename.isBlank()) {
            throw new IllegalArgumentException("Invalid uploaded filename.");
        }

        if (filename.length() > 255) {
            filename = filename.substring(filename.length() - 255);
        }

        byte[] mediaData;
        try (InputStream input = part.getInputStream()) {
            mediaData = input.readAllBytes();
        }

        if (mediaData.length == 0) {
            throw new IllegalArgumentException("The uploaded file is empty.");
        }

        String detectedType = detectMediaType(mediaData);

        logUploadDebug(filename, contentType, mediaData);

        if (detectedType == null) {
            throw new IllegalArgumentException(
                "Unsupported file type. Supported images: JPG, PNG and WEBP. " +
                "Supported videos: MP4, WebM and MOV."
            );
        }

        boolean isVideo = detectedType.startsWith("video/");
        long maximumSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;

        if (part.getSize() > maximumSize) {
            throw new IllegalArgumentException(
                isVideo
                    ? "Maximum video size is 25 MB."
                    : "Maximum photo size is 25 MB."
            );
        }

        // Trust what the bytes say rather than the declared MIME type.
        contentType = detectedType;

        // The bytes go to disk; the row keeps only the type and the file name.
        String storedName = MediaStorage.save(mediaData, contentType);

        String sql =
            "UPDATE crop_reports SET photo_data = NULL, " +
            "photo_content_type = ?, photo_filename = ? " +
            "WHERE report_id = ? AND user_id = ?";

        String previousName = null;
        boolean saved = false;

        try (
            Connection connection = getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
        ) {
            // An earlier upload for this report is replaced by the new one.
            try (PreparedStatement previous = connection.prepareStatement(
                "SELECT photo_filename FROM crop_reports " +
                "WHERE report_id = ? AND user_id = ? AND photo_data IS NULL"
            )) {
                previous.setLong(1, reportId);
                previous.setLong(2, userId);

                try (ResultSet rs = previous.executeQuery()) {
                    if (rs.next()) {
                        previousName = rs.getString("photo_filename");
                    }
                }
            }

            statement.setString(1, contentType);
            statement.setString(2, storedName);
            statement.setLong(3, reportId);
            statement.setLong(4, userId);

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

            saved = true;
        } finally {
            // The new file must not stay behind when the row was not updated.
            if (!saved) {
                MediaStorage.delete(storedName);
            }
        }

        if (previousName != null && !previousName.equals(storedName)) {
            MediaStorage.delete(previousName);
        }

        sendJson(
            response,
            HttpServletResponse.SC_OK,
            true,
            "Photo or video uploaded successfully."
        );
    }

    private void logUploadDebug(
        String filename,
        String contentType,
        byte[] data
    ) {
        StringBuilder signature = new StringBuilder();
        int bytesToShow = Math.min(data.length, 16);

        for (int i = 0; i < bytesToShow; i++) {
            signature.append(String.format("%02X ", data[i] & 0xFF));
        }

        log(
            "UPLOAD DEBUG | filename=" + filename +
            " | contentType=" + contentType +
            " | size=" + data.length +
            " | firstBytes=" + signature
        );
    }

    // ============================================================
    // FILE SIGNATURE DETECTION
    // ============================================================

    private String detectMediaType(byte[] data) {

        if (data == null || data.length == 0) {
            return null;
        }

        if (startsWith(data, 0xFF, 0xD8, 0xFF)) {
            return "image/jpeg";
        }

        if (startsWith(
            data,
            0x89, 0x50, 0x4E, 0x47,
            0x0D, 0x0A, 0x1A, 0x0A
        )) {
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

    private boolean isQuickTime(byte[] data) {
        return data != null &&
            data.length >= 12 &&
            data[4] == 'f' && data[5] == 't' &&
            data[6] == 'y' && data[7] == 'p' &&
            data[8] == 'q' && data[9] == 't';
    }

    private boolean startsWith(byte[] data, int... signature) {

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

    private boolean isWebp(byte[] data) {
        return data != null &&
            data.length >= 12 &&
            data[0] == 'R' &&
            data[1] == 'I' &&
            data[2] == 'F' &&
            data[3] == 'F' &&
            data[8] == 'W' &&
            data[9] == 'E' &&
            data[10] == 'B' &&
            data[11] == 'P';
    }

    private boolean containsFtyp(byte[] data) {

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

    // ============================================================
    // RETRIEVE PHOTO OR VIDEO
    // GET /api/reports/{id}/photo
    // ============================================================

    private void getReportMedia(
        HttpServletRequest request,
        long reportId,
        Long userId,
        HttpServletResponse response
    ) throws SQLException, IOException {

        setCorsHeaders(request, response);

        String sql =
            "SELECT photo_data, photo_content_type, photo_filename " +
            "FROM crop_reports WHERE report_id = ? AND user_id = ?";

        try (
            Connection connection = getConnection();
            PreparedStatement statement = connection.prepareStatement(sql)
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
                String contentType = rs.getString("photo_content_type");
                String filename = rs.getString("photo_filename");

                if (contentType == null || (media == null && filename == null)) {
                    sendJson(
                        response,
                        HttpServletResponse.SC_NOT_FOUND,
                        false,
                        "No media is attached to this report."
                    );
                    return;
                }

                // Reports saved before the move to disk still hold the bytes.
                if (media == null) {
                    try {
                        media = MediaStorage.read(filename);
                    } catch (IOException | IllegalArgumentException e) {
                        log("Stored media file is missing for report " + reportId, e);
                        sendJson(
                            response,
                            HttpServletResponse.SC_NOT_FOUND,
                            false,
                            "The media file for this report is missing."
                        );
                        return;
                    }
                }

                String safeFilename = filename == null
                    ? "report-media"
                    : filename.replaceAll("[^a-zA-Z0-9._-]", "_");

                if (safeFilename.isBlank()) {
                    safeFilename = "report-media";
                }

                response.setContentType(contentType);
                response.setHeader(
                    "Content-Disposition",
                    "inline; filename=\"" + safeFilename + "\""
                );
                response.setHeader("X-Content-Type-Options", "nosniff");
                response.setHeader("Cache-Control", "private, no-store");
                
                // --- Range Request Handling (for Video/Audio streaming) ---
                long rangeStart = 0;
                long rangeEnd = media.length - 1;
                boolean isPartial = false;
                String rangeHeader = request.getHeader("Range");

                if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
                    String rangeSpec = rangeHeader.substring("bytes=".length()).trim();
                    int dashPos = rangeSpec.indexOf('-');
                    
                    if (dashPos != -1) {
                        try {
                            String startStr = rangeSpec.substring(0, dashPos).trim();
                            String endStr = rangeSpec.substring(dashPos + 1).trim();

                            if (!startStr.isEmpty()) {
                                rangeStart = Long.parseLong(startStr);
                            }
                            if (!endStr.isEmpty()) {
                                rangeEnd = Long.parseLong(endStr);
                            }

                            if (rangeStart < 0) rangeStart = 0;
                            if (rangeEnd >= media.length) rangeEnd = media.length - 1;

                            if (rangeStart > rangeEnd) {
                                response.setStatus(HttpServletResponse.SC_REQUESTED_RANGE_NOT_SATISFIABLE);
                                response.setHeader("Content-Range", "bytes */" + media.length);
                                return;
                            }
                            isPartial = true;
                        } catch (NumberFormatException e) {
                            // Ignore malformed ranges, serve full content
                            rangeStart = 0;
                            rangeEnd = media.length - 1;
                            isPartial = false;
                        }
                    }
                }

                long contentLength = rangeEnd - rangeStart + 1;

                if (isPartial) {
                    response.setStatus(HttpServletResponse.SC_PARTIAL_CONTENT);
                    response.setHeader("Content-Range", "bytes " + rangeStart + "-" + rangeEnd + "/" + media.length);
                } else {
                    response.setStatus(HttpServletResponse.SC_OK);
                }

                response.setHeader("Content-Length", String.valueOf(contentLength));
                response.setHeader("Accept-Ranges", "bytes");

                response.getOutputStream().write(media, (int) rangeStart, (int) contentLength);
            }
        }
    }

    // ============================================================
    // JSON RESPONSE HELPERS
    // ============================================================

    private void sendJson(
        HttpServletResponse response,
        int status,
        Object data
    ) throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setStatus(status);
        response.getWriter().write(gson.toJson(data));
    }

    private void sendJson(
        HttpServletResponse response,
        int status,
        boolean success,
        String message
    ) throws IOException {

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", success);
        result.put("message", message);
        sendJson(response, status, result);
    }
}