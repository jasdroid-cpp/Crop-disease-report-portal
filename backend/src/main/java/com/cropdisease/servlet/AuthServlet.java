
package com.cropdisease.servlet;

import java.io.BufferedReader;
import java.io.IOException;
import java.sql.SQLException;
import java.util.ArrayDeque;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import com.cropdisease.config.AuditLogger;
import com.cropdisease.config.CorsConfig;
import com.cropdisease.config.CsrfGuard;
import com.cropdisease.model.User;
import com.cropdisease.service.AuthService;
import com.cropdisease.service.DuplicateEmailException;
import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import com.google.gson.JsonParser;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

@WebServlet("/api/auth/*")
public class AuthServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    private final AuthService authService = new AuthService();
    private final Gson gson = new Gson();

    // ============================================================
    // CORS
    // The allowed origins live in CorsConfig, so every servlet agrees.
    // ============================================================

    private void setCorsHeaders(
            HttpServletRequest request,
            HttpServletResponse response) {

        CorsConfig.applyHeaders(request, response, "GET, POST, DELETE, OPTIONS");
    }

    // Handle browser CORS preflight requests
    @Override
    protected void doOptions(
            HttpServletRequest request,
            HttpServletResponse response) {

        setCorsHeaders(request, response);
        response.setStatus(HttpServletResponse.SC_NO_CONTENT);
    }

    // ==================================
    // CHECK LOGIN SESSION
    // GET /api/auth/me
    // ==================================

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        setCorsHeaders(request, response);

        String path = request.getPathInfo();

        if (!"/me".equals(path)) {
            sendResponse(
                response,
                HttpServletResponse.SC_NOT_FOUND,
                false,
                "Invalid authentication endpoint."
            );
            return;
        }

        // Get existing session without creating a new one
        HttpSession session = request.getSession(false);

        // If the user is not logged in
        if (session == null || session.getAttribute("userId") == null) {
            sendResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "You are not logged in."
            );
            return;
        }

        // Build authenticated user information
        Map<String, Object> user = new LinkedHashMap<>();

        user.put("userId", session.getAttribute("userId"));
        user.put("fullName", session.getAttribute("fullName"));
        user.put("email", session.getAttribute("email"));
        user.put("mobileNumber", session.getAttribute("mobileNumber"));
        user.put("role", session.getAttribute("role"));

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("success", true);
        result.put("message", "Session active.");
        result.put("user", user);

        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write(gson.toJson(result));
    }

    // ==================================
    // HANDLE REGISTRATION, LOGIN, LOGOUT
    // ==================================

    @Override
    protected void doPost(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        setCorsHeaders(request, response);

        if (!CsrfGuard.isTrusted(request)) {
            sendResponse(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                false,
                "Request blocked: unexpected origin."
            );
            return;
        }

        String path = request.getPathInfo();

        try {

            if ("/register".equals(path)) {

                if (!allowGuestOrRegisterAttempt(request)) {
                    response.setHeader("Retry-After", "300");
                    sendResponse(
                        response,
                        TOO_MANY_REQUESTS,
                        false,
                        "Too many attempts. Please wait a few minutes and try again."
                    );
                    return;
                }

                register(request, response);

            } else if ("/login".equals(path)) {

                if (!allowLoginAttempt(request)) {
                    response.setHeader("Retry-After", "300");
                    sendResponse(
                        response,
                        TOO_MANY_REQUESTS,
                        false,
                        "Too many login attempts. Please wait a few minutes and try again."
                    );
                    return;
                }

                login(request, response);

            } else if ("/guest".equals(path)) {

                if (!allowGuestOrRegisterAttempt(request)) {
                    response.setHeader("Retry-After", "300");
                    sendResponse(
                        response,
                        TOO_MANY_REQUESTS,
                        false,
                        "Too many attempts. Please wait a few minutes and try again."
                    );
                    return;
                }

                guest(request, response);

            } else if ("/logout".equals(path)) {
                logout(request, response);

            } else {
                sendResponse(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "Invalid authentication endpoint."
                );
            }

        } catch (DuplicateEmailException e) {

            sendResponse(
                response,
                HttpServletResponse.SC_CONFLICT,
                false,
                e.getMessage()
            );

        } catch (IllegalArgumentException e) {

            sendResponse(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );

        } catch (SQLException e) {

            log("Database error in AuthServlet", e);

            sendResponse(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "A database error occurred."
            );

        } catch (Exception e) {

            log("Authentication error", e);

            sendResponse(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "Something went wrong."
            );
        }
    }

    // ==================================
    // DELETE ACCOUNT
    // DELETE /api/auth/account
    // Permanently removes the logged-in user and all their reports.
    // ==================================

    @Override
    protected void doDelete(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        request.setCharacterEncoding("UTF-8");

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        setCorsHeaders(request, response);

        if (!CsrfGuard.isTrusted(request)) {
            sendResponse(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                false,
                "Request blocked: unexpected origin."
            );
            return;
        }

        String path = request.getPathInfo();

        if (!"/account".equals(path)) {
            sendResponse(
                response,
                HttpServletResponse.SC_NOT_FOUND,
                false,
                "Invalid authentication endpoint."
            );
            return;
        }

        HttpSession session = request.getSession(false);

        if (session == null || session.getAttribute("userId") == null) {
            sendResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Please log in first."
            );
            return;
        }

        try {

            long userId = Long.parseLong(
                String.valueOf(session.getAttribute("userId"))
            );

            // A stolen session alone must not be enough to erase the account.
            boolean deleted = authService.deleteAccount(
                userId,
                currentPasswordOf(request)
            );

            if (!deleted) {
                sendResponse(
                    response,
                    HttpServletResponse.SC_NOT_FOUND,
                    false,
                    "This account no longer exists."
                );
                return;
            }

            AuditLogger.logAccountDeletion(request, userId);

            session.invalidate();

            sendResponse(
                response,
                HttpServletResponse.SC_OK,
                true,
                "Your account and all its reports were permanently deleted."
            );

        } catch (NumberFormatException e) {

            sendResponse(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                false,
                "Invalid login session."
            );

        } catch (IllegalArgumentException e) {

            // For example a missing or wrong current password.
            sendResponse(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                false,
                e.getMessage()
            );

        } catch (SQLException e) {

            log("Database error while deleting an account", e);

            sendResponse(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                false,
                "Could not delete the account."
            );
        }
    }

    // ==================================
    // LOGIN RATE LIMIT
    // Slows down password guessing: at most MAX_LOGIN_ATTEMPTS
    // attempts per client address inside LOGIN_WINDOW_MS.
    // ==================================

    private static final int TOO_MANY_REQUESTS = 429;

    private static final int MAX_LOGIN_ATTEMPTS = 10;

    private static final long LOGIN_WINDOW_MS = 5L * 60L * 1000L;

    // The table is held in memory, so it is kept to a fixed maximum size.
    // A new address is refused when the table is full, which keeps the limit
    // working instead of silently forgetting old counters.
    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final Map<String, ArrayDeque<Long>> loginAttempts =
        new ConcurrentHashMap<>();

    private boolean allowLoginAttempt(HttpServletRequest request) {
        return allowAttempt(loginAttempts, request, MAX_LOGIN_ATTEMPTS, LOGIN_WINDOW_MS);
    }

    private boolean allowAttempt(
            Map<String, ArrayDeque<Long>> table,
            HttpServletRequest request,
            int maximum,
            long windowMs) {

        long now = System.currentTimeMillis();
        long windowStart = now - windowMs;

        pruneExpired(table, windowStart);

        String key = clientAddress(request);

        if (!table.containsKey(key) && table.size() >= MAX_TRACKED_CLIENTS) {
            return false;
        }

        ArrayDeque<Long> times = table.computeIfAbsent(
            key,
            unused -> new ArrayDeque<>()
        );

        synchronized (times) {
            while (!times.isEmpty() && times.peekFirst() < windowStart) {
                times.pollFirst();
            }

            if (times.size() >= maximum) {
                return false;
            }

            times.addLast(now);
            return true;
        }
    }

    /**
     * Drops counters whose last attempt is older than the window, then drops
     * empty entries. Keeps a long run of different addresses from growing the
     * table without limit.
     */
    private void pruneExpired(
            Map<String, ArrayDeque<Long>> table,
            long windowStart) {

        if (table.isEmpty()) {
            return;
        }

        table.entrySet().removeIf(entry -> {
            ArrayDeque<Long> times = entry.getValue();
            synchronized (times) {
                while (!times.isEmpty() && times.peekFirst() < windowStart) {
                    times.pollFirst();
                }
                return times.isEmpty();
            }
        });
    }

    /**
     * Reads the password sent in the body of DELETE /api/auth/account.
     * Returns null when the body is missing or not valid JSON.
     */
    private String currentPasswordOf(HttpServletRequest request)
            throws IOException {

        String raw = readBody(request);

        if (raw.isBlank()) {
            return null;
        }

        try {
            JsonElement element = JsonParser.parseString(raw);

            if (element == null || !element.isJsonObject()) {
                return null;
            }

            return getValue(element.getAsJsonObject(), "currentPassword");

        } catch (JsonParseException e) {
            return null;
        }
    }

    private String clientAddress(HttpServletRequest request) {

        // Use the direct connection address. X-Forwarded-For can be spoofed,
        // so it is only read when a trusted proxy is in front of the server.
        String remote = request.getRemoteAddr();
        return remote == null ? "unknown" : remote;
    }

    // ==================================
    // GUEST/REGISTER RATE LIMIT
    // Same idea as login: at most one attempt per address per window.
    // ==================================

    private static final int GUEST_REGISTER_MAX = 10;
    private static final long GUEST_REGISTER_WINDOW_MS = 5L * 60L * 1000L;
    private final Map<String, ArrayDeque<Long>> guestRegisterAttempts =
        new ConcurrentHashMap<>();

    private boolean allowGuestOrRegisterAttempt(HttpServletRequest request) {
        return allowAttempt(
            guestRegisterAttempts,
            request,
            GUEST_REGISTER_MAX,
            GUEST_REGISTER_WINDOW_MS
        );
    }

    // ==================================
    // READ JSON REQUEST BODY
    // ==================================

    private static final int MAX_AUTH_BODY_CHARS = 16 * 1024;

    /**
     * Reads the request body with a hard size limit, so a very large body
     * cannot exhaust server memory.
     */
    private String readBody(HttpServletRequest request) throws IOException {
        long declared = request.getContentLengthLong();

        if (declared > MAX_AUTH_BODY_CHARS) {
            throw new IllegalArgumentException("Request body is too large.");
        }

        StringBuilder raw = new StringBuilder();
        int total = 0;
        char[] buffer = new char[2048];

        try (BufferedReader reader = request.getReader()) {
            int read;
            while ((read = reader.read(buffer)) != -1) {
                total += read;
                if (total > MAX_AUTH_BODY_CHARS) {
                    throw new IllegalArgumentException("Request body is too large.");
                }
                raw.append(buffer, 0, read);
            }
        }

        return raw.toString();
    }

    private JsonObject readJsonBody(HttpServletRequest request)
            throws IOException {

        String raw = readBody(request);

        try {
            JsonElement element = JsonParser.parseString(raw);

            if (element == null || !element.isJsonObject()) {
                throw new IllegalArgumentException(
                    "A valid JSON object is required."
                );
            }

            return element.getAsJsonObject();

        } catch (JsonParseException e) {
            throw new IllegalArgumentException(
                "Invalid JSON request body."
            );
        }
    }

    private String getValue(JsonObject json, String key) {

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

    // ==================================
    // USER REGISTRATION
    // POST /api/auth/register
    // ==================================

    private void register(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException, SQLException {

        JsonObject json = readJsonBody(request);

        String fullName = getValue(json, "fullName");
        String email = getValue(json, "email");
        String mobileNumber = getValue(json, "mobileNumber");
        String password = getValue(json, "password");
        String role = getValue(json, "role");

        User user = authService.register(
            fullName,
            email,
            mobileNumber,
            password,
            role
        );

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("success", true);
        result.put("message", "Registration successful.");
        result.put("user", publicUser(user));

        response.setStatus(HttpServletResponse.SC_CREATED);
        response.getWriter().write(gson.toJson(result));
    }

    // ==================================
    // USER LOGIN
    // POST /api/auth/login
    // ==================================

    private void login(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException, SQLException {

        JsonObject json = readJsonBody(request);

        String email = getValue(json, "email");
        String password = getValue(json, "password");

        User user = authService.login(email, password);

        if (!authService.validateRole(user.getRole())) {
            throw new IllegalArgumentException(
                "Invalid account role."
            );
        }

        // Invalidate previous session
        HttpSession oldSession = request.getSession(false);

        if (oldSession != null) {
            oldSession.invalidate();
        }

        // Create authenticated session
        HttpSession session = request.getSession(true);

        session.setAttribute("userId", user.getUserId());
        session.setAttribute("fullName", user.getFullName());
        session.setAttribute("email", user.getEmail());
        session.setAttribute("mobileNumber", user.getMobileNumber());
        session.setAttribute("role", user.getRole());

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("success", true);
        result.put("message", "Login successful.");
        result.put("user", publicUser(user));

        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write(gson.toJson(result));
    }

    // ==================================
    // GUEST LOGIN
    // POST /api/auth/guest
    // Creates a temporary guest account so a visitor can report a crop
    // problem and delete their own reports without registering.
    // ==================================

    private void guest(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException, SQLException {

        String suffix = UUID.randomUUID()
            .toString()
            .replace("-", "")
            .substring(0, 12)
            .toLowerCase(Locale.ROOT);

        String email = "guest-" + suffix + "@guest.krishimitra.local";
        String mobile = "9" + String.format(
            "%09d",
            Math.abs(UUID.randomUUID().getMostSignificantBits()) % 1000000000L
        );

        User user = authService.register(
            "Guest Farmer",
            email,
            mobile,
            UUID.randomUUID().toString(),
            "user"
        );

        HttpSession oldSession = request.getSession(false);

        if (oldSession != null) {
            oldSession.invalidate();
        }

        HttpSession session = request.getSession(true);

        session.setAttribute("userId", user.getUserId());
        session.setAttribute("fullName", user.getFullName());
        session.setAttribute("email", user.getEmail());
        session.setAttribute("mobileNumber", user.getMobileNumber());
        session.setAttribute("role", user.getRole());

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("success", true);
        result.put("message", "Guest session started.");
        result.put("user", publicUser(user));

        response.setStatus(HttpServletResponse.SC_OK);
        response.getWriter().write(gson.toJson(result));
    }

    // ==================================
    // USER LOGOUT
    // POST /api/auth/logout
    // ==================================

    private void logout(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        HttpSession session = request.getSession(false);

        if (session != null) {
            session.invalidate();
        }

        sendResponse(
            response,
            HttpServletResponse.SC_OK,
            true,
            "Logout successful."
        );
    }

    // ==================================
    // PUBLIC USER DETAILS
    // Never return password hashes
    // ==================================

    private Map<String, Object> publicUser(User user) {

        Map<String, Object> details = new LinkedHashMap<>();

        details.put("userId", user.getUserId());
        details.put("fullName", user.getFullName());
        details.put("email", user.getEmail());
        details.put("mobileNumber", user.getMobileNumber());
        details.put("role", user.getRole());

        return details;
    }

    // ==================================
    // JSON RESPONSE
    // ==================================

    private void sendResponse(
            HttpServletResponse response,
            int status,
            boolean success,
            String message)
            throws IOException {

        Map<String, Object> result = new LinkedHashMap<>();

        result.put("success", success);
        result.put("message", message);

        response.setStatus(status);
        response.getWriter().write(gson.toJson(result));
    }
}
