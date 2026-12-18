package com.cropdisease.servlet;

import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;
import java.util.concurrent.ConcurrentHashMap;

import com.cropdisease.config.CorsConfig;
import com.cropdisease.config.CsrfGuard;
import com.cropdisease.config.StructuredLogger;
import com.google.gson.Gson;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

/**
 * KrishiMitra AI assistant.
 *
 * Proxies a farming-focused chat conversation to any OpenAI-compatible chat
 * completions API. Configure it with environment variables:
 *
 *   AI_API_KEY   - provider API key (required to enable the assistant)
 *                  (AI_API_KEY, ARK_API_KEY and OPENAI_API_KEY all work)
 *   AI_API_URL   - chat completions endpoint, default BytePlus ModelArk:
 *                  https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
 *   AI_MODEL     - model id, default: seed-2-0-lite-260428
 *
 * Values are looked up in this order: environment variable, JVM system
 * property, then backend/src/main/resources/ai.properties (git-ignored). The
 * properties file accepts the same names, one per line:
 *
 *   AI_API_KEY=ark-...
 *   AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
 *   AI_MODEL=seed-2-0-lite-260428
 *
 * When no key is configured the servlet answers 503 and the frontend falls back
 * to its on-device knowledge-base assistant, so the chat keeps working offline.
 */
@WebServlet("/api/ai-assistant")
public class AiAssistantServlet extends HttpServlet {

    private static final long serialVersionUID = 1L;

    private static final int MAX_MESSAGES = 10;
    private static final int MAX_MESSAGE_LENGTH = 4000;
    private static final int MAX_REPLY_LENGTH = 6000;

    private static final String DEFAULT_API_URL =
        "https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions";

    private static final String DEFAULT_MODEL = "seed-2-0-lite-260428";

    private static final String SYSTEM_PROMPT =
        "You are KrishiMitra AI, a friendly and highly knowledgeable farming " +
        "assistant for Indian farmers. You answer every question about crops, " +
        "vegetables, fruits, flowers, herbs, organic farming, seeds, sowing " +
        "time, spacing, seed rate, irrigation, soil health, soil testing, " +
        "fertilizers and nutrients, compost and manure, crop diseases, pests, " +
        "weeds, crop rotation, harvesting, storage, post-harvest handling, " +
        "livestock interaction with crops, farm machinery, weather effects on " +
        "crops, government farming schemes and farm economics. " +
        "Rules: give practical, specific and safe advice in simple language; " +
        "use short paragraphs or numbered steps; always mention doses in " +
        "measurable units and remind the user to follow the product label and " +
        "local agriculture office guidance for pesticides and chemicals; prefer " +
        "organic and low-cost options where they work; if the user writes in " +
        "Hindi, Marathi or another Indian language, reply in that language; if " +
        "a question needs a lab test or field visit, say so honestly instead of " +
        "guessing; keep answers under about 200 words unless the user asks for " +
        "more detail; never claim to be a doctor for humans or give medical " +
        "advice beyond safe farm chemical handling.";

    private final Gson gson = new Gson();

    /** Key/value settings loaded from ai.properties once per deployment. */
    private static final Properties FILE_SETTINGS = loadFileSettings();

    private static Properties loadFileSettings() {

        Properties settings = new Properties();

        // 1. Optional explicit file path.
        String explicit = System.getenv("AI_CONFIG_FILE");

        if (explicit == null || explicit.isBlank()) {
            explicit = System.getProperty("AI_CONFIG_FILE");
        }

        if (explicit != null && ! explicit.isBlank()) {
            try (InputStream input = new FileInputStream(explicit.trim())) {
                settings.load(input);
            } catch (IOException e) {
                // Reported through the missing-key path if nothing else is set.
            }
        }

        // 2. ai.properties on the classpath (src/main/resources).
        try (InputStream input =
                 AiAssistantServlet.class.getResourceAsStream("/ai.properties")) {
            if (input != null) {
                settings.load(input);
            }
        } catch (IOException e) {
            // Ignore - defaults and environment variables still apply.
        }

        // 3. ai.properties in the working directory (useful when running from an IDE).
        try (InputStream input = new FileInputStream("ai.properties")) {
            settings.load(input);
        } catch (IOException e) {
            // Optional file.
        }

        return settings;
    }

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    // ============================================================
    // CORS
    // ============================================================

    private void setCorsHeaders(
        HttpServletRequest request,
        HttpServletResponse response
    ) {
        CorsConfig.applyHeaders(request, response, "POST, GET, OPTIONS");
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
    // PER-USER RATE LIMIT
    // At most MAX_REQUESTS_PER_MINUTE questions per user per minute.
    // ============================================================

    private static final int MAX_REQUESTS_PER_MINUTE = 15;

    // Guest accounts are created without registering, so they get a smaller
    // share of the paid provider credits.
    private static final int GUEST_REQUESTS_PER_MINUTE = 5;

    // The log is held in memory, so entries are dropped when they fall out of
    // the window. It cannot grow into a leak.
    private static final int MAX_TRACKED_USERS = 10_000;

    private final Map<Long, ArrayDeque<Long>> requestLog =
        new ConcurrentHashMap<>();

    private boolean withinRateLimit(long userId, int limit) {

        long now = System.currentTimeMillis();
        long windowStart = now - 60_000L;

        // SECURITY: Prevent untracked users from exceeding capacity
        // Evict old entries if we're at capacity to make room for new users
        if (requestLog.size() >= MAX_TRACKED_USERS) {
            pruneRequestLog(windowStart, Long.MIN_VALUE);  // Clean up old timestamps
            if (requestLog.size() >= MAX_TRACKED_USERS) {
                return false;  // Still full after cleanup
            }
        }

        pruneRequestLog(windowStart, userId);

        ArrayDeque<Long> timestamps =
            requestLog.computeIfAbsent(userId, id -> new ArrayDeque<>());

        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < windowStart) {
                timestamps.pollFirst();
            }

            if (timestamps.size() >= limit) {
                return false;
            }

            timestamps.addLast(now);
            return true;
        }
    }

    private void pruneRequestLog(long windowStart, long activeUserId) {

        if (requestLog.isEmpty()) {
            return;
        }

        requestLog.entrySet().removeIf(entry -> {
            if (entry.getKey() == activeUserId) {
                return false;
            }

            ArrayDeque<Long> times = entry.getValue();

            synchronized (times) {
                while (!times.isEmpty() && times.peekFirst() < windowStart) {
                    times.pollFirst();
                }
                return times.isEmpty();
            }
        });
    }

    private long parseUserId(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }

        try {
            return Long.parseLong(String.valueOf(value).trim());
        } catch (NumberFormatException e) {
            return -1L;
        }
    }

    // ============================================================
    // READ CONFIGURATION
    // ============================================================

    private String setting(String name) {

        String value = System.getenv(name);

        if (value == null || value.isBlank()) {
            value = System.getProperty(name);
        }

        if (value == null || value.isBlank()) {
            value = FILE_SETTINGS.getProperty(name);
        }

        return value == null || value.isBlank() ? null : value.trim();
    }

    private String apiKey() {

        String key = setting("AI_API_KEY");

        if (key == null) {
            key = setting("ARK_API_KEY");
        }

        if (key == null) {
            key = setting("OPENAI_API_KEY");
        }

        return key;
    }

    // ============================================================
    // POST /api/ai-assistant
    // Body: { "messages": [ { "role": "user", "content": "..." } ] }
    // ============================================================

    @Override
    protected void doPost(
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {

        setCorsHeaders(request, response);
        request.setCharacterEncoding("UTF-8");

        if (!CsrfGuard.isTrusted(request)) {
            sendJson(
                response,
                HttpServletResponse.SC_FORBIDDEN,
                "Request blocked: unexpected origin."
            );
            return;
        }

        // The assistant spends paid provider credits, so it is only available
        // to logged-in users and is capped per user.
        HttpSession session = request.getSession(false);
        Object sessionUserId = session == null ? null : session.getAttribute("userId");

        if (sessionUserId == null) {
            sendJson(
                response,
                HttpServletResponse.SC_UNAUTHORIZED,
                "Please log in to use the AI assistant."
            );
            return;
        }

        long userId = parseUserId(sessionUserId);
        String email = String.valueOf(session.getAttribute("email"));
        boolean guest = Boolean.TRUE.equals(session.getAttribute("guest"))
            || (email != null && !email.isBlank() && email.startsWith("guest-"));

        int limit = guest ? GUEST_REQUESTS_PER_MINUTE : MAX_REQUESTS_PER_MINUTE;

        if (!withinRateLimit(userId, limit)) {
            response.setHeader("Retry-After", "60");
            sendJson(
                response,
                429, // Too Many Requests
                "You are asking too quickly. Please wait a minute and try again."
            );
            return;
        }

        // SECURITY: Limit request body size to prevent resource exhaustion
        // 100 KB max - prevents abuse via large payloads
        long contentLength = request.getContentLengthLong();
        if (contentLength > 100_000) {
            sendJson(response, HttpServletResponse.SC_REQUEST_ENTITY_TOO_LARGE,
                "Request body too large. Maximum size is 100 KB.");
            return;
        }

        // SECURITY: Min content length check - empty requests are not useful
        if (contentLength <= 0) {
            sendJson(response, HttpServletResponse.SC_BAD_REQUEST,
                "Request body is empty.");
            return;
        }

        String key = apiKey();

        if (key == null) {
            // The frontend uses this to fall back to its local assistant.
            sendJson(
                response,
                HttpServletResponse.SC_SERVICE_UNAVAILABLE,
                "The AI service is not configured yet."
            );
            return;
        }

        List<Map<String, String>> messages;

        try {
            messages = readMessages(request);
        } catch (IllegalArgumentException e) {
            // SECURITY: Log suspicious pattern in invalid JSON
            String ip = request.getRemoteAddr();
            StructuredLogger.warn("Invalid AI request from " + ip +
                ": " + e.getMessage(), Map.of(
                    "ipAddress", ip,
                    "endpoint", "/api/ai-assistant"
            ));
            sendJson(response, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
            return;
        }

        if (messages.isEmpty()) {
            // SECURITY: Log suspicious pattern for empty requests
            String ip = request.getRemoteAddr();
            StructuredLogger.warn("Empty AI request from " + ip,
                Map.of("ipAddress", ip, "endpoint", "/api/ai-assistant")
            );
            sendJson(
                response,
                HttpServletResponse.SC_BAD_REQUEST,
                "Please ask a question."
            );
            return;
        }

        String apiUrl = setting("AI_API_URL");
        String model = setting("AI_MODEL");

        JsonObject payload = new JsonObject();
        payload.addProperty("model", model == null ? DEFAULT_MODEL : model);
        payload.addProperty("temperature", 0.4);
        payload.addProperty("max_tokens", 700);

        JsonArray jsonMessages = new JsonArray();

        JsonObject system = new JsonObject();
        system.addProperty("role", "system");
        system.addProperty("content", SYSTEM_PROMPT);
        jsonMessages.add(system);

        for (Map<String, String> message : messages) {
            JsonObject item = new JsonObject();
            item.addProperty("role", message.getOrDefault("role", "user"));
            item.addProperty("content", message.getOrDefault("content", ""));
            jsonMessages.add(item);
        }

        payload.add("messages", jsonMessages);

        try {
            HttpRequest aiRequest = HttpRequest.newBuilder()
                .uri(URI.create(apiUrl == null ? DEFAULT_API_URL : apiUrl))
                .timeout(Duration.ofSeconds(45))
                .header("Content-Type", "application/json")
                .header("Authorization", "Bearer " + key)
                .POST(HttpRequest.BodyPublishers.ofString(gson.toJson(payload)))
                .build();

            HttpResponse<String> aiResponse = httpClient.send(
                aiRequest,
                HttpResponse.BodyHandlers.ofString()
            );

            if (aiResponse.statusCode() < 200 || aiResponse.statusCode() >= 300) {
                log(
                    "AI provider returned HTTP " + aiResponse.statusCode() +
                    ": " + shorten(aiResponse.body(), 400)
                );
                sendJson(
                    response,
                    HttpServletResponse.SC_BAD_GATEWAY,
                    "The AI service could not answer right now."
                );
                return;
            }

            String reply = extractReply(aiResponse.body());

            if (reply == null || reply.isBlank()) {
                sendJson(
                    response,
                    HttpServletResponse.SC_BAD_GATEWAY,
                    "The AI service returned an empty answer."
                );
                return;
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("success", true);
            result.put("reply", shorten(reply, MAX_REPLY_LENGTH));
            sendJson(response, HttpServletResponse.SC_OK, result);

        } catch (IOException | InterruptedException e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log("AI request failed: " + e.getMessage());
            sendJson(
                response,
                HttpServletResponse.SC_BAD_GATEWAY,
                "Could not reach the AI service."
            );
        } catch (RuntimeException e) {
            log("Unexpected AI error.", e);
            sendJson(
                response,
                HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                "Something went wrong while answering."
            );
        }
    }

    // ============================================================
    // HELPERS
    // ============================================================

    private List<Map<String, String>> readMessages(
        HttpServletRequest request
    ) throws IOException {

        JsonElement root;

        try {
            root = JsonParser.parseReader(request.getReader());
        } catch (com.google.gson.JsonParseException e) {
            throw new IllegalArgumentException("Invalid JSON request.");
        }

        if (root == null || !root.isJsonObject()) {
            throw new IllegalArgumentException(
                "Please send a JSON object with a messages array."
            );
        }

        JsonElement messagesElement = root.getAsJsonObject().get("messages");

        if (messagesElement == null || !messagesElement.isJsonArray()) {
            throw new IllegalArgumentException("The messages array is required.");
        }

        JsonArray array = messagesElement.getAsJsonArray();
        List<Map<String, String>> messages = new ArrayList<>();
        int start = Math.max(0, array.size() - MAX_MESSAGES);

        for (int i = start; i < array.size(); i++) {

            JsonElement element = array.get(i);

            if (element == null || !element.isJsonObject()) {
                continue;
            }

            JsonObject object = element.getAsJsonObject();
            JsonElement roleElement = object.get("role");
            JsonElement contentElement = object.get("content");

            if (contentElement == null || contentElement.isJsonNull()) {
                continue;
            }

            if (!contentElement.isJsonPrimitive()) {
                continue;
            }

            String role = roleElement != null && roleElement.isJsonPrimitive()
                ? roleElement.getAsString()
                : "user";

            if (!"user".equals(role) && !"assistant".equals(role)) {
                role = "user";
            }

            String content = contentElement.getAsString().trim();

            if (content.isBlank()) {
                continue;
            }

            if (content.length() > MAX_MESSAGE_LENGTH) {
                throw new IllegalArgumentException(
                    "Message exceeds maximum allowed length."
                );
            }

            Map<String, String> message = new LinkedHashMap<>();
            message.put("role", role);
            message.put("content", content);
            messages.add(message);
        }

        return messages;
    }

    private String extractReply(String body) {

        try {
            JsonElement root = JsonParser.parseString(body);

            if (root == null || !root.isJsonObject()) {
                return null;
            }

            JsonElement choicesElement = root.getAsJsonObject().get("choices");

            if (choicesElement == null || !choicesElement.isJsonArray()) {
                return null;
            }

            JsonArray choices = choicesElement.getAsJsonArray();

            if (choices.isEmpty()) {
                return null;
            }

            JsonElement message = choices.get(0).getAsJsonObject().get("message");

            if (message == null || !message.isJsonObject()) {
                return null;
            }

            JsonElement content = message.getAsJsonObject().get("content");

            return content == null || content.isJsonNull()
                ? null
                : content.getAsString();

        } catch (com.google.gson.JsonParseException | IllegalStateException e) {
            return null;
        }
    }

    private String shorten(String value, int maximum) {

        if (value == null) {
            return "";
        }

        String trimmed = value.trim();

        return trimmed.length() > maximum
            ? trimmed.substring(0, maximum)
            : trimmed;
    }

    private void sendJson(
        HttpServletResponse response,
        int status,
        String message
    ) throws IOException {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("success", status < 400);
        result.put("message", message);
        sendJson(response, status, result);
    }

    private void sendJson(
        HttpServletResponse response,
        int status,
        Map<String, Object> data
    ) throws IOException {
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("X-Content-Type-Options", "nosniff");
        response.setStatus(status);
        response.getWriter().write(gson.toJson(data));
    }
}
