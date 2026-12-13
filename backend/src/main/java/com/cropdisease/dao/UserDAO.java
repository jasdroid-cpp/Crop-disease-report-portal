
package com.cropdisease.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import com.cropdisease.config.DatabaseConfig;
import com.cropdisease.config.MediaStorage;
import com.cropdisease.model.User;

public class UserDAO {

    private static final String GUEST_EMAIL_PATTERN =
        "guest-%@guest.krishimitra.local";

    // 1. Check whether email already exists
    public boolean emailExists(String email) throws SQLException {

        String sql = "SELECT 1 FROM users WHERE email = ? LIMIT 1";

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement(sql)
        ) {
            ps.setString(1, email);

            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    // 2. Register a new user
    public User createUser(User user) throws SQLException {

        String sql =
            "INSERT INTO users "
            + "(full_name, email, mobile_number, password_hash, role) "
            + "VALUES (?, ?, ?, ?, ?)";

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement(
                sql,
                PreparedStatement.RETURN_GENERATED_KEYS
            )
        ) {

            ps.setString(1, user.getFullName());
            ps.setString(2, user.getEmail());
            ps.setString(3, user.getMobileNumber());
            ps.setString(4, user.getPasswordHash());
            ps.setString(5, user.getRole());

            int affectedRows = ps.executeUpdate();

            if (affectedRows == 0) {
                throw new SQLException("User registration failed.");
            }

            try (ResultSet keys = ps.getGeneratedKeys()) {

                if (keys.next()) {
                    user.setUserId(keys.getLong(1));
                } else {
                    throw new SQLException(
                        "Could not retrieve generated user ID."
                    );
                }
            }
        }

        return user;
    }

    // 3. Permanently delete a user and every crop report they own
    public boolean deleteUser(long userId) throws SQLException {

        try (Connection con = DatabaseConfig.getConnection()) {
            con.setAutoCommit(false);

            try {
                // Files on disk for this user's photos and videos. They are
                // removed after the rows are committed.
                List<String> mediaNames = storedMediaNames(
                    con,
                    "SELECT photo_filename FROM crop_reports "
                    + "WHERE user_id = ? AND photo_data IS NULL",
                    List.of(userId)
                );

                // Status history must go first: its foreign keys do not
                // cascade, so a leftover row blocks both the report and the
                // user delete.
                deleteIgnoringMissingTable(
                    con,
                    "DELETE FROM report_status_history WHERE changed_by = ?",
                    userId
                );

                deleteIgnoringMissingTable(
                    con,
                    "DELETE FROM report_status_history WHERE report_id IN "
                    + "(SELECT report_id FROM crop_reports WHERE user_id = ?)",
                    userId
                );

                // Reports (and the photos stored inside them) go next so the
                // user row is never referenced by leftover reports.
                deleteIgnoringMissingTable(
                    con,
                    "DELETE FROM crop_reports WHERE user_id = ?",
                    userId
                );

                int deleted;

                try (PreparedStatement ps = con.prepareStatement(
                    "DELETE FROM users WHERE user_id = ?"
                )) {
                    ps.setLong(1, userId);
                    deleted = ps.executeUpdate();
                }

                con.commit();

                mediaNames.forEach(MediaStorage::delete);

                return deleted > 0;

            } catch (SQLException | RuntimeException e) {
                con.rollback();
                throw e;
            }
        }
    }

    private List<String> storedMediaNames(
            Connection con,
            String sql,
            List<Long> ids
    ) throws SQLException {

        List<String> names = new ArrayList<>();

        try (PreparedStatement ps = con.prepareStatement(sql)) {
            for (int i = 0; i < ids.size(); i++) {
                ps.setLong(i + 1, ids.get(i));
            }

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    String name = rs.getString(1);
                    if (name != null && !name.isBlank()) {
                        names.add(name);
                    }
                }
            }
        } catch (SQLException e) {
            if (!isMissingTable(e)) {
                throw e;
            }
        }

        return names;
    }

    // 3b. Delete guest accounts that are older than the retention period.
    // Guests are created without registering, so they must not stay forever.
    public int deleteInactiveGuests(int retentionDays) throws SQLException {

        if (retentionDays <= 0) {
            throw new IllegalArgumentException("Retention must be positive.");
        }

        try (Connection con = DatabaseConfig.getConnection()) {
            con.setAutoCommit(false);

            try {
                List<Long> guestIds = new ArrayList<>();

                // MySQL rejects "DELETE FROM users ... IN (SELECT ... FROM users)",
                // so the IDs are read first and passed as plain values below.
                try (PreparedStatement ps = con.prepareStatement(
                    "SELECT user_id FROM users WHERE email LIKE ? "
                    + "AND created_at < DATE_SUB(NOW(), INTERVAL ? DAY) FOR UPDATE"
                )) {
                    ps.setString(1, GUEST_EMAIL_PATTERN);
                    ps.setInt(2, retentionDays);

                    try (ResultSet rs = ps.executeQuery()) {
                        while (rs.next()) {
                            guestIds.add(rs.getLong(1));
                        }
                    }
                }

                if (guestIds.isEmpty()) {
                    con.commit();
                    return 0;
                }

                String ids = String.join(
                    ",",
                    Collections.nCopies(guestIds.size(), "?")
                );

                List<String> mediaNames = storedMediaNames(
                    con,
                    "SELECT photo_filename FROM crop_reports "
                    + "WHERE photo_data IS NULL AND user_id IN (" + ids + ")",
                    guestIds
                );

                // History of their reports first (no cascade on that key).
                deleteIn(
                    con,
                    "DELETE FROM report_status_history WHERE report_id IN "
                    + "(SELECT report_id FROM crop_reports WHERE user_id IN (" + ids + "))",
                    guestIds
                );

                // History entries they created on other reports.
                deleteIn(
                    con,
                    "DELETE FROM report_status_history WHERE changed_by IN (" + ids + ")",
                    guestIds
                );

                deleteIn(
                    con,
                    "DELETE FROM crop_reports WHERE user_id IN (" + ids + ")",
                    guestIds
                );

                int deleted = deleteIn(
                    con,
                    "DELETE FROM users WHERE user_id IN (" + ids + ")",
                    guestIds
                );

                con.commit();

                mediaNames.forEach(MediaStorage::delete);

                return deleted;

            } catch (SQLException | RuntimeException e) {
                con.rollback();
                throw e;
            }
        }
    }

    private int deleteIn(
            Connection con,
            String sql,
            List<Long> ids
    ) throws SQLException {

        try (PreparedStatement ps = con.prepareStatement(sql)) {
            for (int i = 0; i < ids.size(); i++) {
                ps.setLong(i + 1, ids.get(i));
            }
            return ps.executeUpdate();
        } catch (SQLException e) {
            if (!isMissingTable(e)) {
                throw e;
            }
            return 0;
        }
    }

    private void deleteIgnoringMissingTable(
            Connection con,
            String sql,
            long value
    ) throws SQLException {

        try (PreparedStatement ps = con.prepareStatement(sql)) {
            ps.setLong(1, value);
            ps.executeUpdate();
        } catch (SQLException e) {
            if (!isMissingTable(e)) {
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

    // 3c. Find user using the numeric id
    public User findById(long userId) throws SQLException {

        String sql =
            "SELECT user_id, full_name, email, mobile_number, "
            + "password_hash, role "
            + "FROM users WHERE user_id = ? LIMIT 1";

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement(sql)
        ) {
            ps.setLong(1, userId);

            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) {
                    return null;
                }

                User user = new User();

                user.setUserId(rs.getLong("user_id"));
                user.setFullName(rs.getString("full_name"));
                user.setEmail(rs.getString("email"));
                user.setMobileNumber(rs.getString("mobile_number"));
                user.setPasswordHash(rs.getString("password_hash"));
                user.setRole(rs.getString("role"));

                return user;
            }
        }
    }

    // 4. Find user using email
    public User findByEmail(String email) throws SQLException {

        String sql =
            "SELECT user_id, full_name, email, mobile_number, "
            + "password_hash, role "
            + "FROM users WHERE email = ? LIMIT 1";

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement(sql)
        ) {

            ps.setString(1, email);

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {

                    User user = new User();

                    user.setUserId(rs.getLong("user_id"));
                    user.setFullName(rs.getString("full_name"));
                    user.setEmail(rs.getString("email"));

                    user.setMobileNumber(
                        rs.getString("mobile_number")
                    );

                    user.setPasswordHash(
                        rs.getString("password_hash")
                    );

                    user.setRole(rs.getString("role"));

                    return user;
                }
            }
        }

        return null;
    }
}
