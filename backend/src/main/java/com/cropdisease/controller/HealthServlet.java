package com.cropdisease.controller;

import java.io.IOException;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import com.cropdisease.config.DatabaseConfig;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@WebServlet("/api/health")
public class HealthServlet extends HttpServlet {

    @Override
    protected void doGet(
            HttpServletRequest request,
            HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement("SELECT DATABASE()");
            ResultSet rs = ps.executeQuery()
        ) {
            String database = rs.next() ? rs.getString(1) : null;

            response.setStatus(200);
            response.getWriter().write(
                "{\"status\":\"success\",\"backend\":\"running\",\"database\":\"connected\",\"databaseName\":\""
                + esc(database == null ? "" : database) + "\"}"
            );

        } catch (Exception e) {
            getServletContext().log("Database connection failed", e);

            // A failed health check must not be reported as success.
            response.setStatus(503);
            response.getWriter().write(
                "{\"status\":\"error\",\"backend\":\"running\",\"database\":\"disconnected\"}"
            );
        }
    }

    /** Escape a value before embedding it in a JSON string. */
    private static String esc(String value) {
        StringBuilder sb = new StringBuilder(value.length());
        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);
            switch (c) {
                case '"' -> sb.append("\\\"");
                case '\\' -> sb.append("\\\\");
                case '\n' -> sb.append("\\n");
                case '\r' -> sb.append("\\r");
                case '\t' -> sb.append("\\t");
                default -> {
                    if (c < 0x20) sb.append(String.format("\\u%04x", (int) c));
                    else sb.append(c);
                }
            }
        }
        return sb.toString();
    }
}
