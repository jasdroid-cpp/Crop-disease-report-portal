package com.cropdisease.config;

import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;

/**
 * Simple in-memory caching system for frequently accessed data.
 *
 * SECURITY WARNING: This is an in-memory cache with limited persistence.
 * For production deployment, consider using a distributed cache like Redis.
 *
 * FEATURES:
 * - Thread-safe operations using ConcurrentHashMap
 * - Time-based expiration (TTL)
 * - Automatic cleanup of expired entries
 * - Eviction support (re-entrant LRU-like)
 *
 * USE CASES:
 * - Frequently accessed reports
 * - User profile data
 * - AI conversation history
 * - Configuration cache
 *
 * LIMITATIONS:
 * - Data is lost on application restart
 * - No persistence guarantees
 * - Limited to a single JVM instance (not distributed)
 *
 * EXAMPLES:
 *   String report = cache.get("reports:123", () -> fetchData(123), Duration.ofMinutes(5));
 *   cache.put("counter", 42);
 *   Integer count = cache.get("counter", null);
 */
public final class CacheManager {

    private CacheManager() {
        // Prevent instantiation
    }

    /**
     * Maximum number of entries before eviction.
     * SECURITY: Large values could exhaust memory under high load.
     * Recommended: 1000-5000 for production depending on available memory.
     */
    private static final int MAX_SIZE = 1000;

    /**
     * Cache entries with expiration times.
     */
    private static final Map<String, CacheEntry<?>> cache =
        new ConcurrentHashMap<>();

    /**
     * Background cleanup task manager.
     */
    private static final ScheduledExecutorService cleanupExecutor =
        Executors.newSingleThreadScheduledExecutor(r -> {
            Thread thread = new Thread(r, "cache-cleanup");
            thread.setDaemon(true);
            return thread;
        });

    // Initialize periodic cleanup (every 5 minutes)
    static {
        cleanupExecutor.scheduleAtFixedRate(
            CacheManager::cleanupExpiredEntries,
            5, 5, TimeUnit.MINUTES
        );
    }

    /**
     * Cache interface for typed entries.
     *
     * @param <K> Key type
     * @param <V> Value type
     */
    private static class CacheEntry<V> {
        final V value;
        final long expirationTime;

        CacheEntry(V value, Duration ttl) {
            this.value = value;
            this.expirationTime = System.currentTimeMillis() + ttl.toMillis();
        }

        boolean isExpired() {
            return System.currentTimeMillis() > expirationTime;
        }
    }

    /**
     * Get a value from cache or compute it via supplier, then cache for TTL.
     *
     * @param key Cache key
     * @param supplier Function to compute value if not in cache
     * @param ttl Time-to-live for cached value
     * @return Cached value or computed value
     */
    @SuppressWarnings("unchecked")
    public static <V> V get(String key, Function<String, V> supplier, Duration ttl) {
        CacheEntry<V> entry = (CacheEntry<V>) cache.get(key);

        if (entry != null && !entry.isExpired()) {
            // Cache hit
            return entry.value;
        }

        // Cache miss - fetch from supplier
        V value = supplier.apply(key);

        if (value != null) {
            putEntry(key, new CacheEntry<>(value, ttl));
        }

        return value;
    }

    /**
     * Get a value from cache only (no supplier call).
     *
     * @param key Cache key
     * @return Cached value or null if not found/expired
     */
    @SuppressWarnings("unchecked")
    public static <V> V get(String key) {
        CacheEntry<V> entry = (CacheEntry<V>) cache.get(key);
        return entry != null && !entry.isExpired() ? entry.value : null;
    }

    /**
     * Put a value into cache with specified TTL.
     *
     * @param key Cache key
     * @param value Value to cache
     * @param ttl Time-to-live for cached value
     */
    public static <V> void put(String key, V value, Duration ttl) {
        if (value != null) {
            putEntry(key, new CacheEntry<>(value, ttl));
        }
    }

    /**
     * Stores an entry without letting the cache grow past MAX_SIZE.
     * Expired entries are removed first; if the cache is still full, the
     * entry that expires first is evicted.
     */
    private static void putEntry(String key, CacheEntry<?> entry) {
        if (!cache.containsKey(key) && cache.size() >= MAX_SIZE) {
            cleanupExpiredEntries();
            if (cache.size() >= MAX_SIZE) {
                cache.entrySet().stream()
                    .min((a, b) -> Long.compare(
                        a.getValue().expirationTime,
                        b.getValue().expirationTime))
                    .ifPresent(oldest -> cache.remove(oldest.getKey(), oldest.getValue()));
            }
        }
        cache.put(key, entry);
    }

    /**
     * Remove a specific entry from cache.
     *
     * @param key Cache key
     * @return True if entry was removed, false if not found
     */
    public static boolean remove(String key) {
        return cache.remove(key) != null;
    }

    /**
     * Clear all cache entries.
     */
    public static void clear() {
        cache.clear();
    }

    /**
     * Delete all expired entries.
     */
    private static void cleanupExpiredEntries() {
        cache.entrySet().removeIf(entry -> entry.getValue().isExpired());
    }

    /**
     * Get the current number of entries in cache.
     * Used for monitoring and diagnostics.
     *
     * @return Number of active cache entries
     */
    public static int size() {
        return cache.size();
    }

    /**
     * Shut down the cache manager.
     * Call this on application shutdown to clean up resources.
     */
    public static void shutdown() {
        cleanupExecutor.shutdown();
    }
}
