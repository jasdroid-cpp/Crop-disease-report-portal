package com.cropdisease.config;

import static org.junit.jupiter.api.Assertions.*;

import java.io.IOException;
import java.lang.reflect.Proxy;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.Principal;
import java.util.HashMap;
import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

/**
 * Tests for AuditLogger. Uses a proxy request so no servlet container or
 * mocking library is needed.
 */
class AuditLoggerTest {

    private Path logDir;
    private Path logFile;
    private String previousDir;

    @BeforeEach
    void setUp() throws IOException {
        previousDir = System.getProperty("AUDIT_LOG_DIR");
        logDir = Files.createTempDirectory("audit-test");
        logFile = logDir.resolve("audit.log");
        System.setProperty("AUDIT_LOG_DIR", logFile.toString());
    }

    @AfterEach
    void tearDown() throws IOException {
        if (previousDir == null) {
            System.clearProperty("AUDIT_LOG_DIR");
        } else {
            System.setProperty("AUDIT_LOG_DIR", previousDir);
        }
        if (logDir != null && Files.exists(logDir)) {
            try (var stream = Files.walk(logDir)) {
                stream.sorted(java.util.Comparator.reverseOrder())
                    .map(Path::toFile)
                    .forEach(java.io.File::delete);
            }
        }
    }

    private static HttpServletRequest fakeRequest(String remoteAddr, String userAgent,
                                                  HttpSession session, Principal principal) {
        return (HttpServletRequest) Proxy.newProxyInstance(
            HttpServletRequest.class.getClassLoader(),
            new Class<?>[] { HttpServletRequest.class },
            (proxy, called, args) -> switch (called.getName()) {
                case "getRemoteAddr" -> remoteAddr;
                case "getHeader" -> "User-Agent".equals(args[0]) ? userAgent : null;
                case "getSession" -> session;
                case "getUserPrincipal" -> principal;
                default -> null;
            }
        );
    }

    private static HttpSession fakeSession(Object userId) {
        return (HttpSession) Proxy.newProxyInstance(
            HttpSession.class.getClassLoader(),
            new Class<?>[] { HttpSession.class },
            (proxy, called, args) -> "getAttribute".equals(called.getName())
                && "userId".equals(args[0]) ? userId : null
        );
    }

    private static Principal fakePrincipal(String name) {
        return () -> name;
    }

    private String waitForLogLine() throws Exception {
        for (int i = 0; i < 50; i++) {
            if (Files.exists(logFile) && Files.readAllLines(logFile).stream()
                    .anyMatch(line -> !line.isBlank())) {
                return Files.readAllLines(logFile).get(0);
            }
            Thread.sleep(50);
        }
        fail("Audit log file was not written: " + logFile);
        return "";
    }

    @Test
    void testLogWritesToFile() throws Exception {
        HttpServletRequest request = fakeRequest("10.0.0.1", "JUnit", null, null);

        AuditLogger.log(request, "LOGIN", "USER", 7L, "details");

        String line = waitForLogLine();
        assertTrue(line.contains("\"action\":\"LOGIN\""));
        assertTrue(line.contains("\"resourceType\":\"USER\""));
        assertTrue(line.contains("\"resourceId\":7"));
        assertTrue(line.contains("\"ipAddress\":\"10.0.0.1\""));
        assertTrue(line.contains("\"details\":\"details\""));
        assertTrue(line.contains("\"userId\":-1"));
    }

    @Test
    void testLogReturnsWithoutBlocking() {
        HttpServletRequest request = fakeRequest("127.0.0.1", "JUnit", null, null);

        long start = System.currentTimeMillis();
        AuditLogger.log(request, "TEST_ACTION", "TEST_RESOURCE", 1L, "Test details");
        long elapsed = System.currentTimeMillis() - start;

        assertTrue(elapsed < 100, "log() should return quickly, took " + elapsed + "ms");
    }

    @Test
    void testNullResourceIdAndNullRequestDoNotThrow() throws Exception {
        AuditLogger.log(null, "TEST_ACTION", "TEST_RESOURCE", null, null);

        String line = waitForLogLine();
        assertTrue(line.contains("\"resourceId\":-1"));
        assertTrue(line.contains("\"ipAddress\":\"unknown\""));
    }

    @Test
    void testLogEscapesJson() throws Exception {
        HttpServletRequest request = fakeRequest("127.0.0.1", "Agent \"one\"", null, null);

        AuditLogger.log(request, "TEST", "RESOURCE", 1L, "line1\nline2");

        String line = waitForLogLine();
        assertTrue(line.contains("Agent \\\"one\\\""));
        assertTrue(line.contains("line1\\nline2"));
    }

    @Test
    void testLogAccountDeletion() throws Exception {
        AuditLogger.logAccountDeletion(fakeRequest("127.0.0.1", "JUnit", null, null), 456L);

        String line = waitForLogLine();
        assertTrue(line.contains("\"action\":\"DELETE_ACCOUNT\""));
        assertTrue(line.contains("\"resourceId\":456"));
    }

    @Test
    void testLogReportStatusChange() throws Exception {
        AuditLogger.logReportStatusChange(
            fakeRequest("127.0.0.1", "JUnit", null, null),
            1L, 100L, "submitted", "resolved", "Approved by expert"
        );

        String line = waitForLogLine();
        assertTrue(line.contains("submitted"));
        assertTrue(line.contains("resolved"));
        assertTrue(line.contains("Approved by expert"));
    }

    @Test
    void testUserIdExtractionFromSession() {
        HttpServletRequest request = fakeRequest("127.0.0.1", "JUnit",
            fakeSession(789L), null);

        assertEquals(789L, AuditLogger.getUserIdFromRequest(request));
    }

    @Test
    void testUserIdExtractionFromPrincipal() {
        HttpServletRequest request = fakeRequest("127.0.0.1", "JUnit",
            null, fakePrincipal("123"));

        assertEquals(123L, AuditLogger.getUserIdFromRequest(request));
    }

    @Test
    void testUserIdForAnonymousUser() {
        assertEquals(-1L, AuditLogger.getUserIdFromRequest(null));
        assertEquals(-1L, AuditLogger.getUserIdFromRequest(
            fakeRequest("127.0.0.1", "JUnit", null, null)));
    }

    @Test
    void testEscapeJson() {
        String result = AuditLogger.escapeJson("a\"b\\c\nd\re\tf");
        assertEquals("a\\\"b\\\\c\\nd\\re\\tf", result);
        assertEquals("", AuditLogger.escapeJson(null));
        assertEquals("", AuditLogger.escapeJson(""));
    }

    @Test
    void testTruncateString() {
        String longString = "A".repeat(1000);
        String truncated = AuditLogger.truncateString(longString, 50);

        assertEquals(50, truncated.length());
        assertEquals("A".repeat(50), truncated);
        assertEquals("Hello World", AuditLogger.truncateString("Hello World", 100));
        assertEquals("", AuditLogger.truncateString(null, 50));
    }

    @Test
    void testPendingOperationsMonitoring() throws Exception {
        HttpServletRequest request = fakeRequest("127.0.0.1", "JUnit", null, null);

        AuditLogger.log(request, "TEST", "RESOURCE", 1L, "Details");
        AuditLogger.log(request, "TEST", "RESOURCE", 2L, "Details");

        assertTrue(AuditLogger.getPendingOperations() >= 0);
        waitForLogLine();
    }

    @Test
    void testMultipleLogEntriesAreProcessed() throws Exception {
        HttpServletRequest request = fakeRequest("127.0.0.1", "JUnit", null, null);

        for (int i = 0; i < 10; i++) {
            AuditLogger.log(request, "MULTI_TEST", "RESOURCE", (long) i, "Entry " + i);
        }

        for (int i = 0; i < 50; i++) {
            if (Files.exists(logFile) && Files.readAllLines(logFile).size() >= 10) {
                break;
            }
            Thread.sleep(50);
        }

        assertEquals(10, Files.readAllLines(logFile).size());
        assertEquals(0, AuditLogger.getPendingOperations());
    }
}
