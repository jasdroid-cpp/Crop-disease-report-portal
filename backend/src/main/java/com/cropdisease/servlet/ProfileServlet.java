package com.cropdisease.servlet;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.LinkedHashMap;
import java.util.Map;

import com.cropdisease.config.ApiResponseCodes;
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
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        // Get authenticated user from session
        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            sendError(response, ApiResponseCodes.UNAUTHORIZED, "Please log in first.");
            return;
        }

        try {
            long userId = Long.parseLong(String.valueOf(session.getAttribute("userId")));
            Map<String, Object> profile = getUserProfile(userId);

            if (profile == null) {
                sendError(response, ApiResponseCodes.NOT_FOUND, "User profile not found.");
                return;
            }

            sendJson(response, HttpServletResponse.SC_OK, profile);
        } catch (NumberFormatException e) {
            sendError(response, ApiResponseCodes.UNAUTHORIZED, "Invalid login session.");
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

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        HttpSession session = request.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            sendError(response, ApiResponseCodes.UNAUTHORIZED, "Please log in first.");
            return;
        }

        try {
            updateProfile(request, response);
        } catch (IllegalArgumentException e) {
            sendError(response, ApiResponseCodes.BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            log("Error updating profile", e);
            sendError(response, ApiResponseCodes.INTERNAL_SERVER_ERROR, "Could not update profile. Please try again.");
        }
    }

    /**
     * Updates user profile (name, mobile number) and optional password
     */
    private void updateProfile(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException, SQLException {

        JsonObject body = readJsonBody(request);

        long userId = Long.parseLong(String.valueOf(request.getSession(false).getAttribute("userId")));

        String fullName = body.has("fullName") ? body.get("fullName").getAsString() : null;
        String mobileNumber = body.has("mobileNumber") ? body.get("mobileNumber").getAsString() : null;
        String password = body.has("password") ? body.get("password").getAsString() : null;
        String currentPassword = body.has("currentPassword")
            ? body.get("currentPassword").getAsString()
            : null;

        if (fullName == null && mobileNumber == null && password == null) {
            throw new IllegalArgumentException("No fields to update.");
        }

        // A stolen session alone must not be enough to change the password.
        if (password != null) {
            requireCurrentPassword(userId, currentPassword);
        }

        try (Connection connection = DatabaseConfig.getConnection()) {
            connection.setAutoCommit(false);

            try {
                // Update user fields
                if (fullName != null) {
                    updateFullName(connection, userId, fullName.trim());
                }
                if (mobileNumber != null) {
                    updateMobileNumber(connection, userId, mobileNumber.trim());
                }
                if (password != null) {
                    updatePassword(connection, userId, password);
                }

                connection.commit();
                sendJson(response, HttpServletResponse.SC_OK, true, "Profile updated successfully.");
            } catch (SQLException e) {
                connection.rollback();
                throw e;
            }
        }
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

        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException("Password must be at least 8 characters long.");
        }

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
                profile.put("createdAt", rs.getTimestamp("created_at").toInstant().toString());

                return profile;
            }
        }
    }

    private JsonObject readJsonBody(HttpServletRequest request) throws IOException {
        try {
            JsonElement element = JsonParser.parseReader(request.getReader());
            if (element == null || !element.isJsonObject()) {
                throw new IllegalArgumentException("A valid JSON object is required.");
            }
            return element.getAsJsonObject();
        } catch (com.google.gson.JsonParseException e) {
            throw new IllegalArgumentException("Invalid JSON request.");
        }
    }

    private void sendError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", false);
        result.put("message", message);
        response.getWriter().write(gson.toJson(result));
    }

    private void sendJson(HttpServletResponse response, int status, Object data) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setStatus(status);
        response.getWriter().write(gson.toJson(data));
    }

    private void sendJson(HttpServletResponse response, int status, boolean success, String message) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setStatus(status);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", success);
        result.put("message", message);
        response.getWriter().write(gson.toJson(result));
    }
}
