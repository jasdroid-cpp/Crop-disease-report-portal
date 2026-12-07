package com.cropdisease.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

public class DatabaseConfig {

    private static final String URL = "jdbc:mysql://localhost:3306/krishimitra?useSSL=false&serverTimezone=UTC";

    private static final Properties PROPS = loadProps();

    private static final String USER = required("DB_USER", PROPS.getProperty("db.user", "root"));

    private static final String PASSWORD = required("DB_PASSWORD", PROPS.getProperty("db.password"));

    static {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            System.out.println("MySQL JDBC Driver Loaded!");
        } catch (ClassNotFoundException e) {
            throw new ExceptionInInitializerError(e);
        }
    }

    private static Properties loadProps() {
        Properties props = new Properties();
        // Optional local file (not committed); environment variables always win.
        try (InputStream in = DatabaseConfig.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (in != null) {
                props.load(in);
            }
        } catch (IOException e) {
            // Ignore: env vars / defaults still apply.
        }
        return props;
    }

    private static String required(String envName, String fallback) {
        String value = System.getenv(envName);
        if (value == null || value.isBlank()) {
            value = fallback;
        }
        return value;
    }

    public static Connection getConnection()
            throws SQLException {

        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}
