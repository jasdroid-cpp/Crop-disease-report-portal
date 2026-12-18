package com.cropdisease.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.SQLException;
import java.util.Properties;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

/**
 * MySQL access through a shared connection pool with TLS encryption.
 *
 * Configuration is read from environment variables first, then from an
 * optional db.properties on the classpath (see db.properties.example), then
 * from the local-development defaults.
 *
 * IMPORTANT SECURITY:
 * - Do NOT use 'root' in production
 * - Always use TLS encryption (requireTLS=true)
 * - Use dedicated database user with minimal privileges
 *
 * For production deployment, create a dedicated database user with minimal privileges:
 *
 * CREATE USER 'krishimitra_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD';
 * GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'krishimitra_user'@'localhost';
 * FLUSH PRIVILEGES;
 *
 * Recommended environment variables:
 *   DB_USER=krishimitra_user
 *   DB_PASSWORD=YOUR_STRONG_PASSWORD
 *
 * Then configure in db.properties (optional):
 *   db.user=krishimitra_user
 *   db.password=YOUR_STRONG_PASSWORD
 *
 * Environment Variables:
 *   DB_URL        jdbc:mysql://localhost:3306/krishimitra?useTLS=true&requireTLS=true (DB_URL, default URL below)
 *   DB_USER       MySQL user (for production, use dedicated user NOT root)
 *   DB_PASSWORD   MySQL password
 *   DB_POOL_SIZE  maximum pooled connections (default 10)
 */
public class DatabaseConfig {

    /**
     * useTLS=true&requireTLS=true: Encrypt database connections with TLS.
     * - requireTLS=true: REQUIRES connection to use TLS; will be rejected without encryption
     * - prevents plaintext transmission of credentials and data over network
     * - This is CRITICAL for production security
     */
    private static final String DEFAULT_URL =
        "jdbc:mysql://localhost:3306/krishimitra?useTLS=true&requireTLS=true&sslMode=REQUIRED&allowPublicKeyRetrieval=true&serverTimezone=UTC";

    private static final Properties PROPS = loadProps();

    private static final String URL =
        setting("DB_URL", "db.url", DEFAULT_URL);

    private static final String USER =
        setting("DB_USER", "db.user", "root");  // WARNING: Use dedicated user in production!

    private static final String PASSWORD =
        setting("DB_PASSWORD", "db.password", null);

    private static final int POOL_SIZE = poolSize();

    private static volatile HikariDataSource dataSource;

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

    private static String setting(String envName, String propertyName, String fallback) {
        String value = System.getenv(envName);
        if (value == null || value.isBlank()) {
            value = PROPS.getProperty(propertyName);
        }
        if (value == null || value.isBlank()) {
            value = fallback;
        }
        return value;
    }

    private static int poolSize() {
        String value = setting("DB_POOL_SIZE", "db.pool.size", "10");
        try {
            int size = Integer.parseInt(value.trim());
            return size > 0 ? size : 10;
        } catch (NumberFormatException e) {
            return 10;
        }
    }

    private static HikariDataSource dataSource() throws SQLException {
        HikariDataSource current = dataSource;

        if (current != null) {
            return current;
        }

        synchronized (DatabaseConfig.class) {
            if (dataSource == null) {
                dataSource = createDataSource();
            }
            return dataSource;
        }
    }

    private static HikariDataSource createDataSource() throws SQLException {
        if (PASSWORD == null) {
            throw new SQLException(
                "Database password is not configured. Set DB_PASSWORD or db.password in db.properties."
            );
        }

        try {
            HikariConfig config = new HikariConfig();
            config.setPoolName("krishimitra-pool");
            config.setDriverClassName("com.mysql.cj.jdbc.Driver");
            config.setJdbcUrl(URL);
            config.setUsername(USER);
            config.setPassword(PASSWORD);
            config.setMaximumPoolSize(POOL_SIZE);
            config.setMinimumIdle(Math.min(2, POOL_SIZE));
            config.setConnectionTimeout(10_000);
            config.setIdleTimeout(600_000);
            return new HikariDataSource(config);
        } catch (RuntimeException e) {
            throw new SQLException("Could not create the database connection pool: " + e.getMessage(), e);
        }
    }

    public static Connection getConnection() throws SQLException {
        return dataSource().getConnection();
    }
}
