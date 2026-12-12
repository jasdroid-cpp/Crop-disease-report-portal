package com.cropdisease.config;

import java.net.URI;
import java.util.Locale;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Blocks cross-site request forgery on changing requests.
 *
 * Login uses a cookie, so another site could send a changing request (delete
 * an account, change a report) with the user's cookie. This check rejects a
 * changing request when its Origin (or Referer) points at another host.
 *
 * A request is trusted when:
 *   1. it is a read-only method (GET, HEAD, OPTIONS), or
 *   2. it carries no Origin and no Referer (curl, servers, old clients), or
 *   3. the Origin host equals the host of this request (the app itself), or
 *   4. the Origin is listed in CORS_ALLOWED_ORIGINS.
 *
 * Nothing here replaces the login check. It only rejects a request that a
 * browser says came from another site.
 */
public final class CsrfGuard {

    private CsrfGuard() {
        // Prevent object creation
    }

    public static boolean isTrusted(HttpServletRequest request) {

        if (request == null || request.getMethod() == null) {
            return false;
        }

        String method = request.getMethod().toUpperCase(Locale.ROOT);

        if ("GET".equals(method) || "HEAD".equals(method) || "OPTIONS".equals(method)) {
            return true;
        }

        String source = request.getHeader("Origin");

        if (source == null || source.isBlank()) {
            source = request.getHeader("Referer");
        }

        // No browser header: a non-browser client. The cookie cannot be
        // replayed by another site without a browser, so allow it.
        if (source == null || source.isBlank()) {
            return true;
        }

        String host = hostOf(source);
        String serverName = request.getServerName();

        if (host != null && serverName != null && host.equalsIgnoreCase(serverName)) {
            return true;
        }

        return CorsConfig.isAllowed(source);
    }

    private static String hostOf(String value) {

        try {
            String host = URI.create(value.trim()).getHost();

            return host == null || host.isBlank() ? null : host;

        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
