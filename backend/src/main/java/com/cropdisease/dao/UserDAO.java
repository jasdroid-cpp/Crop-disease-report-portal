
package com.cropdisease.dao;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

import com.cropdisease.config.DatabaseConfig;
import com.cropdisease.model.User;

public class UserDAO {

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
                // Reports (and the photos stored inside them) go first so the
                // user row is never referenced by leftover reports.
                try (PreparedStatement ps = con.prepareStatement(
                    "DELETE FROM crop_reports WHERE user_id = ?"
                )) {
                    ps.setLong(1, userId);
                    ps.executeUpdate();
                } catch (SQLException e) {
                    if (!isMissingTable(e)) {
                        throw e;
                    }
                }

                int deleted;

                try (PreparedStatement ps = con.prepareStatement(
                    "DELETE FROM users WHERE user_id = ?"
                )) {
                    ps.setLong(1, userId);
                    deleted = ps.executeUpdate();
                }

                con.commit();
                return deleted > 0;

            } catch (SQLException | RuntimeException e) {
                con.rollback();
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
