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
        response.setHeader("X-Content-Type-Options", "nosniff");

        try (
            Connection con = DatabaseConfig.getConnection();
            PreparedStatement ps = con.prepareStatement("SELECT DATABASE()");
            ResultSet rs = ps.executeQuery()
        ) {
            response.setStatus(200);
            response.getWriter().write(
                "{\"status\":\"success\",\"backend\":\"running\",\"database\":\"connected\"}"
            );

        } catch (Exception e) {
            getServletContext().log("Database connection failed", e);
            System.err.println("Database connection failed: " + e);
            e.printStackTrace();

            // A failed health check must not be reported as success.
            response.setStatus(503);
            response.getWriter().write(
                "{\"status\":\"error\",\"backend\":\"running\",\"database\":\"disconnected\"}"
            );
        }
    }

}
