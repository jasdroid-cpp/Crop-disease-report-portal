package com.cropdisease.config;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import org.junit.jupiter.api.Test;

import jakarta.servlet.http.HttpServletRequest;

/**
 * A small fake request keeps the test free of a servlet container and of a
 * mocking library.
 */
class CsrfGuardTest {

    @Test
    void readingIsAlwaysAllowed() {
        assertTrue(CsrfGuard.isTrusted(fake("GET", "https://evil.example", null)));
        assertTrue(CsrfGuard.isTrusted(fake("HEAD", "https://evil.example", null)));
        assertTrue(CsrfGuard.isTrusted(fake("OPTIONS", "https://evil.example", null)));
    }

    @Test
    void otherSiteIsRejected() {
        assertFalse(CsrfGuard.isTrusted(fake("POST", "https://evil.example", null)));
        assertFalse(CsrfGuard.isTrusted(fake("DELETE", "https://evil.example", null)));
        assertFalse(CsrfGuard.isTrusted(fake("PATCH", "http://127.0.0.1:5173", null)));
    }

    @Test
    void sameHostIsAllowed() {
        assertTrue(CsrfGuard.isTrusted(fake("POST", "http://localhost:5173", null)));
        assertTrue(CsrfGuard.isTrusted(fake("POST", "http://localhost:5174", null)));
    }

    @Test
    void refererIsCheckedWhenOriginIsMissing() {
        assertTrue(
            CsrfGuard.isTrusted(fake("POST", null, "http://localhost:5173/report-problem"))
        );
        assertFalse(
            CsrfGuard.isTrusted(fake("POST", null, "https://evil.example/page"))
        );
    }

    @Test
    void requestWithoutBrowserHeadersIsAllowed() {
        // curl and other tools send no Origin and no Referer.
        assertTrue(CsrfGuard.isTrusted(fake("POST", null, null)));
    }

    @Test
    void nullOriginIsRejected() {
        // A sandboxed page sends the literal value "null".
        assertFalse(CsrfGuard.isTrusted(fake("POST", "null", null)));
    }

    private static HttpServletRequest fake(String method, String origin, String referer) {

        Map<String, String> headers = new HashMap<>();

        if (origin != null) {
            headers.put("origin", origin);
        }

        if (referer != null) {
            headers.put("referer", referer);
        }

        return (HttpServletRequest) Proxy.newProxyInstance(
            HttpServletRequest.class.getClassLoader(),
            new Class<?>[] { HttpServletRequest.class },
            (proxy, called, args) -> switch (called.getName()) {
                case "getMethod" -> method;
                case "getServerName" -> "localhost";
                case "getHeader" -> headers.get(
                    String.valueOf(args[0]).toLowerCase(Locale.ROOT)
                );
                case "toString" -> "FakeRequest";
                case "hashCode" -> System.identityHashCode(proxy);
                case "equals" -> proxy == args[0];
                default -> defaultValue(called.getReturnType());
            }
        );
    }

    private static Object defaultValue(Class<?> type) {

        if (!type.isPrimitive()) {
            return null;
        }

        if (type == boolean.class) {
            return false;
        }

        if (type == char.class) {
            return '\0';
        }

        if (type == byte.class) {
            return (byte) 0;
        }

        if (type == short.class) {
            return (short) 0;
        }

        if (type == int.class) {
            return 0;
        }

        if (type == long.class) {
            return 0L;
        }

        if (type == float.class) {
            return 0f;
        }

        return 0d;
    }
}
