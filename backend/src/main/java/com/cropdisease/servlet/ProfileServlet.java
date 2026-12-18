package com.cropdisease.servlet;

import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.LinkedHashMap;
import java.util.Map;

import com.cropdisease.config.ApiResponseCodes;
import com.cropdisease.config.CorsConfig;
import com.cropdisease.config.CsrfGuard;
import com.cropdisease.config.DatabaseConfig;
import com.cropdisease.service.PasswordUtil;
import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * User profile management endpoints:
 * - GET /api/profile/me - Get current user profile
 * - PUT /api/profile/me - Update profile information and password
 */
@WebServlet(urlPatterns = "/api/profile/*")
public class ProfileServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    private static final int MAX_BODY_CHARS = 16 * 1024;
    private static final int MAX_FULL_NAME_LENGTH = 120;
    private static final int MAX_MOBILE_LENGTH = 20;
    private static final int MIN_PASSWORD_LENGTH = 8;

    private final Gson gson = new Gson();

    @Override
    public void init() {
        ensureAuditTable();
    }

    /**
     * Databases created before the audit log existed do not have this table.
     * CREATE TABLE IF NOT EXISTS adds it without a manual step.
     */
    private void ensureAuditTable() {
        String auditLog =
            "CREATE TABLE IF NOT EXISTS audit_log (" +
            "audit_id bigint NOT NULL AUTO_INCREMENT," +
            "user_id bigint NOT NULL," +
            "action varchar(50) NOT NULL," +
            "resource_type varchar(50) NOT NULL," +
            "resource_id bigint NOT NULL," +
            "ip_address varchar(45) DEFAULT NULL," +
            "user_agent varchar(255) DEFAULT NULL," +
            "details text," +
            "created_at timestamp NULL DEFAULT CURRENT_TIMESTAMP," +
            "PRIMARY KEY (audit_id)," +
            "KEY user_id (user_id)," +
            "KEY action (action)," +
            "KEY created_at (created_at)," +
            "KEY resource_type_resource_id (resource_type, resource_id)," +
            "CONSTRAINT audit_log_ibfk_1 FOREIGN KEY (user_id) " +
            "REFERENCES users (user_id) ON DELETE CASCADE" +
            ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";

        try (
            Connection connection = DatabaseConfig.getConnection();
            Statement statement = connection.createStatement()
        ) {
            statement.executeUpdate(auditLog);
        } catch (SQLException e) {
            log("Could not prepare the audit log table", e);
        }
    }

    @Override
    protected void doOptions(
            HttpServletRequest request,
            HttpServletResponse response) {

        CorsConfig.applyHeaders(request, response, "GET, PUT, OPTIONS");
        response.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        CorsConfig.applyHeaders(request, response, "GET, PUT, OPTIONS");

        Long userId = getLoggedInUserId(request, response);
        if (userId == null) {
            return;
        }

        try {
            Map<String, Object> profile = getUserProfile(userId);

            if (profile == null) {
                sendError(response, ApiResponseCodes.NOT_FOUND, "User profile not found.");
                return;
            }

            sendJson(response, HttpServletResponse.SC_OK, profile);
        } catch (SQLException e) {
            log("Error retrieving user profile", e);
            sendError(response, ApiResponseCodes.INTERNAL_SERVER_ERROR, "Could not retrieve profile.");
        }
    }

    @Override
    protected void doPut(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        CorsConfig.applyHeaders(request, response, "GET, PUT, OPTIONS");

        if (!CsrfGuard.isTrusted(request)) {
            sendError(response, ApiResponseCodes.FORBIDDEN, "Request blocked: unexpected origin.");
            return;
        }

        HttpSession session = request.getSession(false);
        Long userId = getLoggedInUserId(request, response);
        if (userId == null || session == null) {
            return;
        }

        try {
            updateProfile(request, response, session, userId);
        } catch (IllegalArgumentException e) {
            sendError(response, ApiResponseCodes.BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            log("Error updating profile", e);
            sendError(response, ApiResponseCodes.INTERNAL_SERVER_ERROR, "Could not update profile. Please try again.");
        }
    }

    private Long getLoggedInUserId(
            HttpServletRequest request,
            HttpServletResponse response) throws IOException {

        HttpSession session = request.getSession(false);
        Object value = session == null ? null : session.getAttribute("userId");

        if (value == null) {
            sendError(response, ApiResponseCodes.UNAUTHORIZED, "Please log in first.");
            return null;
        }

        try {
            long userId = Long.parseLong(String.valueOf(value).trim());
            if (userId <= 0) {
                throw new NumberFormatException("User ID must be positive.");
            }
            return userId;
        } catch (NumberFormatException e) {
            sendError(response, ApiResponseCodes.UNAUTHORIZED, "Invalid login session.");
            return null;
        }
    }

    /**
     * Updates user profile (name, mobile number) and optional password
     */
    private void updateProfile(
            HttpServletRequest request,
            HttpServletResponse response,
            HttpSession session,
            long userId)
            throws IOException, SQLException {

        JsonObject body = readJsonBody(request);

        String fullName = optionalString(body, "fullName");
        String mobileNumber = optionalString(body, "mobileNumber");
        String password = optionalString(body, "password");
        String currentPassword = optionalString(body, "currentPassword");

        if (fullName == null && mobileNumber == null && password == null) {
            throw new IllegalArgumentException("No fields to update.");
        }

        String trimmedName = null;
        if (fullName != null) {
            trimmedName = fullName.trim();
            if (trimmedName.isEmpty()) {
                throw new IllegalArgumentException("Full name is required.");
            }
            if (trimmedName.length() > MAX_FULL_NAME_LENGTH) {
                throw new IllegalArgumentException(
                    "Full name must be " + MAX_FULL_NAME_LENGTH + " characters or fewer."
                );
            }
        }

        String trimmedMobile = null;
        if (mobileNumber != null) {
            trimmedMobile = mobileNumber.trim();
            if (trimmedMobile.isEmpty()) {
                throw new IllegalArgumentException("Mobile number is required.");
            }
            if (trimmedMobile.length() > MAX_MOBILE_LENGTH) {
                throw new IllegalArgumentException("Mobile number is too long.");
            }
        }

        if (password != null) {
            if (password.length() < MIN_PASSWORD_LENGTH) {
                throw new IllegalArgumentException(
                    "Password must be at least " + MIN_PASSWORD_LENGTH + " characters long."
                );
            }
            if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new IllegalArgumentException("Password must not exceed 72 UTF-8 bytes.");
            }
            // A stolen session alone must not be enough to change the password.
            requireCurrentPassword(userId, currentPassword);
        }

        try (Connection connection = DatabaseConfig.getConnection()) {
            connection.setAutoCommit(false);

            try {
                if (trimmedName != null) {
                    updateFullName(connection, userId, trimmedName);
                }
                if (trimmedMobile != null) {
                    updateMobileNumber(connection, userId, trimmedMobile);
                }
                if (password != null) {
                    updatePassword(connection, userId, password);
                }

                connection.commit();
            } catch (SQLException | RuntimeException e) {
                connection.rollback();
                throw e;
            }
        }

        if (trimmedName != null) {
            session.setAttribute("fullName", trimmedName);
        }
        if (trimmedMobile != null) {
            session.setAttribute("mobileNumber", trimmedMobile);
        }

        sendJson(response, HttpServletResponse.SC_OK, true, "Profile updated successfully.");
    }

    private void updateFullName(Connection connection, long userId, String fullName)
            throws SQLException {

        String sql = "UPDATE users SET full_name = ? WHERE user_id = ?";
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, fullName);
            ps.setLong(2, userId);
            int updated = ps.executeUpdate();
            if (updated == 0) {
                throw new SQLException("User not found.");
            }
        }
    }

    private void updateMobileNumber(Connection connection, long userId, String mobileNumber)
            throws SQLException {

        String sql = "UPDATE users SET mobile_number = ? WHERE user_id = ?";
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, mobileNumber);
            ps.setLong(2, userId);
            int updated = ps.executeUpdate();
            if (updated == 0) {
                throw new SQLException("User not found.");
            }
        }
    }

    /**
     * Compares the given password with the saved hash of this user.
     */
    private void requireCurrentPassword(long userId, String currentPassword)
            throws SQLException {

        if (currentPassword == null || currentPassword.isEmpty()) {
            throw new IllegalArgumentException(
                "Enter your current password to set a new one."
            );
        }

        String savedHash = null;

        try (Connection connection = DatabaseConfig.getConnection();
             PreparedStatement ps = connection.prepareStatement(
                 "SELECT password_hash FROM users WHERE user_id = ?"
             )) {

            ps.setLong(1, userId);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    savedHash = rs.getString("password_hash");
                }
            }
        }

        if (savedHash == null) {
            throw new IllegalArgumentException("This account no longer exists.");
        }

        if (!PasswordUtil.verifyPassword(currentPassword, savedHash)) {
            throw new IllegalArgumentException(
                "Your current password is incorrect."
            );
        }
    }

    private void updatePassword(Connection connection, long userId, String password)
            throws SQLException {

        String hash = PasswordUtil.hashPassword(password);

        String sql = "UPDATE users SET password_hash = ? WHERE user_id = ?";
        try (PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setString(1, hash);
            ps.setLong(2, userId);
            int updated = ps.executeUpdate();
            if (updated == 0) {
                throw new SQLException("User not found.");
            }
        }
    }

    private Map<String, Object> getUserProfile(long userId) throws SQLException {
        String sql = "SELECT user_id, full_name, email, mobile_number, role, created_at " +
                     "FROM users WHERE user_id = ?";

        try (Connection connection = DatabaseConfig.getConnection();
             PreparedStatement ps = connection.prepareStatement(sql)) {
            ps.setLong(1, userId);

            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }

                Map<String, Object> profile = new LinkedHashMap<>();
                profile.put("userId", rs.getLong("user_id"));
                profile.put("fullName", rs.getString("full_name"));
                profile.put("email", rs.getString("email"));
                profile.put("mobileNumber", rs.getString("mobile_number"));
                profile.put("role", rs.getString("role"));

                Timestamp createdAt = rs.getTimestamp("created_at");
                profile.put("createdAt", createdAt == null ? null : createdAt.toInstant().toString());

                return profile;
            }
        }
    }

    private String readBody(HttpServletRequest request) throws IOException {

        long declared = request.getContentLengthLong();
        if (declared > MAX_BODY_CHARS) {
            throw new IllegalArgumentException("Request body is too large.");
        }

        StringBuilder raw = new StringBuilder();
        int total = 0;
        char[] buffer = new char[2048];

        try (BufferedReader reader = request.getReader()) {
            int read;
            while ((read = reader.read(buffer)) != -1) {
                total += read;
                if (total > MAX_BODY_CHARS) {
                    throw new IllegalArgumentException("Request body is too large.");
                }
                raw.append(buffer, 0, read);
            }
        }

        return raw.toString();
    }

    private JsonObject readJsonBody(HttpServletRequest request) throws IOException {
        String raw = readBody(request);

        try {
            JsonElement element = JsonParser.parseString(raw);
            if (element == null || !element.isJsonObject()) {
                throw new IllegalArgumentException("A valid JSON object is required.");
            }
            return element.getAsJsonObject();
        } catch (com.google.gson.JsonParseException e) {
            throw new IllegalArgumentException("Invalid JSON request.");
        }
    }

    private String optionalString(JsonObject body, String key) {
        JsonElement element = body.get(key);

        if (element == null || element.isJsonNull()) {
            return null;
        }

        if (!element.isJsonPrimitive()) {
            throw new IllegalArgumentException("Invalid value for field: " + key);
        }

        return element.getAsString();
    }

    private void sendError(HttpServletResponse response, int status, String message) throws IOException {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", false);
        result.put("message", message);
        sendJson(response, status, result);
    }

    private void sendJson(HttpServletResponse response, int status, Object data) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setStatus(status);
        response.getWriter().write(gson.toJson(data));
    }

    private void sendJson(HttpServletResponse response, int status, boolean success, String message) throws IOException {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", success);
        result.put("message", message);
        sendJson(response, status, result);
    }
}
