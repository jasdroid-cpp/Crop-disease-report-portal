package com.cropdisease.listener;

import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import com.cropdisease.dao.UserDAO;

import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.servlet.annotation.WebListener;

/**
 * Deletes old guest accounts.
 *
 * Every call to /api/auth/guest writes a row in `users`, and nothing else
 * removes it. This job deletes guests older than GUEST_RETENTION_DAYS
 * (default 7) together with their reports.
 *
 * It runs 1 minute after startup and then every 6 hours. A failure (for
 * example, the database is down) is logged and retried on the next run.
 */
@WebListener
public class GuestCleanupListener implements ServletContextListener {

    private static final int DEFAULT_RETENTION_DAYS = 7;

    private static final long RUN_EVERY_HOURS = 6L;

    private ScheduledExecutorService scheduler;

    @Override
    public void contextInitialized(ServletContextEvent event) {

        scheduler = Executors.newSingleThreadScheduledExecutor(runnable -> {
            Thread thread = new Thread(runnable, "guest-cleanup");
            thread.setDaemon(true);
            return thread;
        });

        scheduler.scheduleWithFixedDelay(
            () -> cleanup(event),
            1L,
            RUN_EVERY_HOURS * 60L,
            TimeUnit.MINUTES
        );
    }

    private void cleanup(ServletContextEvent event) {

        try {
            int days = retentionDays();
            int removed = new UserDAO().deleteInactiveGuests(days);

            if (removed > 0) {
                event.getServletContext().log(
                    "Guest cleanup removed " + removed + " guest accounts older than "
                    + days + " days."
                );
            }

        } catch (Exception e) {
            event.getServletContext().log("Guest cleanup failed.", e);
        }
    }

    private int retentionDays() {

        String value = System.getenv("GUEST_RETENTION_DAYS");

        if (value == null || value.isBlank()) {
            value = System.getProperty("GUEST_RETENTION_DAYS");
        }

        if (value == null || value.isBlank()) {
            return DEFAULT_RETENTION_DAYS;
        }

        try {
            int days = Integer.parseInt(value.trim());
            return days > 0 ? days : DEFAULT_RETENTION_DAYS;
        } catch (NumberFormatException e) {
            return DEFAULT_RETENTION_DAYS;
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent event) {

        if (scheduler != null) {
            scheduler.shutdownNow();
            scheduler = null;
        }
    }
}
