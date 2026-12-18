
package com.cropdisease.service;

import com.cropdisease.dao.UserDAO;
import com.cropdisease.model.User;

import java.sql.SQLException;
import java.util.Locale;
import java.util.regex.Pattern;

public class AuthService {

    private final UserDAO userDAO;

    // Constructor
    public AuthService() {
        this.userDAO = new UserDAO();
    }

    // Email validation pattern
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    // Column limits in the `users` table.
    private static final int MAX_FULL_NAME_LENGTH = 120;
    private static final int MAX_EMAIL_LENGTH = 255;
    private static final int MAX_MOBILE_LENGTH = 20;

    // =====================================
    // 1. USER REGISTRATION
    // =====================================

    public User register(
            String fullName,
            String email,
            String mobileNumber,
            String password,
            String role
    ) throws SQLException {

        // Validate input
        if (fullName == null || fullName.trim().isEmpty()) {
            throw new IllegalArgumentException("Full name is required.");
        }

        if (fullName.trim().length() > MAX_FULL_NAME_LENGTH) {
            throw new IllegalArgumentException(
                    "Full name must be " + MAX_FULL_NAME_LENGTH + " characters or fewer."
            );
        }

        if (email == null || email.trim().isEmpty()) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }

        if (email.trim().length() > MAX_EMAIL_LENGTH) {
            throw new IllegalArgumentException("Email address is too long.");
        }

        if (!EMAIL_PATTERN.matcher(email.trim()).matches()) {
            throw new IllegalArgumentException("Enter a valid email address.");
        }

        if (mobileNumber == null || mobileNumber.trim().isEmpty()) {
            throw new IllegalArgumentException("Mobile number is required.");
        }

        if (mobileNumber.trim().length() > MAX_MOBILE_LENGTH) {
            throw new IllegalArgumentException("Mobile number is too long.");
        }

        if (password == null || password.length() < 8) {
            throw new IllegalArgumentException(
                    "Password must contain at least 8 characters."
            );
        }

        // Validate role
        if (role == null) {
            throw new IllegalArgumentException("User role is required.");
        }

        role = role.trim().toLowerCase(Locale.ROOT);

        if (!role.equals("farmer") && !role.equals("user")) {
            throw new IllegalArgumentException("Invalid user role.");
        }

        email = email.trim().toLowerCase(Locale.ROOT);

        // Check duplicate email
        User existingUser = userDAO.findByEmail(email);

        if (existingUser != null) {
            throw new DuplicateEmailException(
                    "An account with this email already exists."
            );
        }

        // Create user object
        User user = new User();

        user.setFullName(fullName.trim());
        user.setEmail(email);
        user.setMobileNumber(mobileNumber.trim());

        // Hash password before saving
        String hashedPassword = PasswordUtil.hashPassword(password);

        user.setPasswordHash(hashedPassword);
        user.setRole(role);

        // Save user in database. The check above can race with a second
        // request, so the unique key decides and its rejection is reported as
        // a duplicate email, not as a server error.
        try {
            userDAO.createUser(user);
        } catch (SQLException e) {
            if (isDuplicateKey(e)) {
                throw new DuplicateEmailException(
                    "An account with this email already exists."
                );
            }
            throw e;
        }

        return user;
    }

    // =====================================
    // 2. USER LOGIN
    // =====================================

    public User login(String email, String password)
            throws SQLException {

        if (email == null || email.trim().isEmpty()
                || password == null || password.isEmpty()) {

            throw new IllegalArgumentException(
                    "Email and password are required."
            );
        }

        email = email.trim().toLowerCase(Locale.ROOT);

        // Find user using email
        User user = userDAO.findByEmail(email);

        if (user == null) {
            throw new IllegalArgumentException(
                    "Invalid email or password."
            );
        }

        // Verify password using BCrypt
        boolean passwordMatches = PasswordUtil.verifyPassword(
                password,
                user.getPasswordHash()
        );

        if (!passwordMatches) {
            throw new IllegalArgumentException(
                    "Invalid email or password."
            );
        }

        return user;
    }

    // =====================================
    // 3. PERMANENT ACCOUNT DELETION
    // The current password must be given, so a stolen session alone cannot
    // erase the account.
    // =====================================

    public boolean deleteAccount(long userId, String currentPassword)
            throws SQLException {

        if (userId <= 0) {
            throw new IllegalArgumentException("Invalid account.");
        }

        requireCurrentPassword(userId, currentPassword);

        return userDAO.deleteUser(userId);
    }

    // =====================================
    // 3b. CURRENT PASSWORD CHECK
    // =====================================

    public void requireCurrentPassword(long userId, String currentPassword)
            throws SQLException {

        if (currentPassword == null || currentPassword.isEmpty()) {
            throw new IllegalArgumentException(
                "Enter your current password to continue."
            );
        }

        User user = userDAO.findById(userId);

        if (user == null) {
            throw new IllegalArgumentException("This account no longer exists.");
        }

        if (!PasswordUtil.verifyPassword(
                currentPassword,
                user.getPasswordHash())) {

            throw new IllegalArgumentException(
                "Your current password is incorrect."
            );
        }
    }

    // MySQL reports a duplicate unique key with SQLState 23000 and
    // error code 1062.
    private boolean isDuplicateKey(SQLException exception) {

        SQLException current = exception;

        while (current != null) {
            if ("23000".equals(current.getSQLState())
                    || current.getErrorCode() == 1062) {
                return true;
            }
            current = current.getNextException();
        }

        return false;
    }

    // =====================================
    // 4. ROLE VALIDATION
    // =====================================

    public boolean validateRole(String role) {

        if (role == null) {
            return false;
        }

        role = role.trim().toLowerCase(Locale.ROOT);

        return role.equals("farmer") || role.equals("user");
    }
}
