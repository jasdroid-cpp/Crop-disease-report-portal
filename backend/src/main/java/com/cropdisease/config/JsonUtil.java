
package com.cropdisease.config;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

public final class JsonUtil {

    // Create a reusable Jackson ObjectMapper
    private static final ObjectMapper MAPPER =
            new ObjectMapper();

    private JsonUtil() {
        // Prevent object creation
    }

    // Convert incoming JSON into a Java object
    public static <T> T readJson(
            HttpServletRequest request,
            Class<T> type
    ) throws IOException {

        return MAPPER.readValue(
                request.getInputStream(),
                type
        );
    }

    // Convert Java object into JSON response
    public static void writeJson(
            HttpServletResponse response,
            int status,
            Object data
    ) throws IOException {

        response.setStatus(status);

        response.setContentType("application/json");

        response.setCharacterEncoding(
                StandardCharsets.UTF_8.name()
        );

        MAPPER.writeValue(
                response.getWriter(),
                data
        );
    }

    // Convert Java object into JSON string
    public static String toJson(Object data)
            throws JsonProcessingException {

        return MAPPER.writeValueAsString(data);
    }

}
