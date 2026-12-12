package com.cropdisease.config;

import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.logging.Logger;

/**
 * The browser origins that may call this API with cookies.
 *
 * Read once per deployment from CORS_ALLOWED_ORIGINS (environment variable,
 * then JVM system property): a comma-separated list of exact origins, such as
 *   CORS_ALLOWED_ORIGINS=https://app.example.com
 *
 * When it is not set, the two local development ports are used:
 *   5173 = Vite dev server
 *   5174 = Docker frontend
 * A deployed frontend on another host is refused until this variable is set,
 * so the fallback logs a warning.
 *
 * All servlets and CsrfGuard read the list from here, so there is only one
 * place to change.
 */
public final class CorsConfig {

    private static final Logger LOG = Logger.getLogger("krishimitra");

    private static final Set<String> DEV_DEFAULTS = Collections.unmodifiableSet(
        new LinkedHashSet<>(Arrays.asList(
            "http://localhost:5173",
            "http://localhost:5174"
        ))
    );

    private static final Set<String> ORIGINS = load();

    private CorsConfig() {
        // Prevent object creation
    }

    public static Set<String> allowedOrigins() {
        return ORIGINS;
    }

    public static boolean isAllowed(String origin) {
        return origin != null && ORIGINS.contains(normalize(origin));
    }

    private static Set<String> load() {

        String configured = System.getenv("CORS_ALLOWED_ORIGINS");

        if (configured == null || configured.isBlank()) {
            configured = System.getProperty("CORS_ALLOWED_ORIGINS");
        }

        if (configured == null || configured.isBlank()) {
            LOG.warning(
                "CORS_ALLOWED_ORIGINS is not set. Only " + DEV_DEFAULTS
                + " may call this API with cookies. Set the variable to your "
                + "frontend origin before you deploy."
            );
            return DEV_DEFAULTS;
        }

        Set<String> origins = new LinkedHashSet<>();

        Arrays.stream(configured.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isEmpty())
            .map(CorsConfig::normalize)
            .forEach(origins::add);

        return origins.isEmpty()
            ? DEV_DEFAULTS
            : Collections.unmodifiableSet(origins);
    }

    /** "https://App.Example.com/" -> "https://app.example.com". */
    private static String normalize(String origin) {
        String value = origin.trim().toLowerCase(Locale.ROOT);

        while (value.endsWith("/")) {
            value = value.substring(0, value.length() - 1);
        }

        return value;
    }
}
