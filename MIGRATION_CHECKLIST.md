# 🛠️ Migration Checklist - Backend Security Improvements
**Date:** 2026-12-15
**Target:** Production-ready backend

---

## ✅ Item 1 - Create Secure MySQL User

### ⚠️ Current Problem
- Database access uses `root` user
- Anyone with database access can modify/delete tables/data
- Violates zero-trust principle

### ✨ Target State
- Dedicated `krishimitra` user with restricted database privileges
- Only permissions: `SELECT`, `INSERT`, `UPDATE`, `DELETE` on `krishimitra` database
- No `DROP`, `ALTER`, `GRANT` permissions

---

### Implementation Steps

#### 1.1 Create the database user

```sql
-- Connect to MySQL
mysql -u root -p

-- Switch to the krishimitra database
USE krishimitra;

-- Create the user (choose a strong password)
CREATE USER 'krishimitra_user'@'localhost' IDENTIFIED BY 'YOUR_STRONG_PASSWORD_HERE';

-- Grant only necessary permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'krishimitra_user'@'localhost';

-- Apply the changes
FLUSH PRIVILEGES;
```

**For Docker deployments** (using `db` service):

```bash
# In your docker-compose.yml, add environment variable
DB_USER: krishimitra_user
DB_PASSWORD: YOUR_STRONG_PASSWORD_HERE

# In backend .env (or docker container env)
DB_USER=krishimitra_user
DB_PASSWORD=YOUR_STRONG_PASSWORD_HERE
```

#### 1.2 Update backend code

Edit `backend/src/main/resources/db.properties` and set:
```properties
db.user=krishimitra_user
db.password=YOUR_STRONG_PASSWORD_HERE
```

Or use environment variables:
```properties
db.user=${DB_USER}
db.password=${DB_PASSWORD}
```

#### 1.3 Verify it works

```bash
# Build the backend
cd backend
mvn clean package -DskipTests

# Start backend with new credentials
docker run -d --name krishimitra-backend \
  -p 8080:8080 \
  -e DB_URL=jdbc:mysql://db:3306/krishimitra?serverTimezone=UTC&useTLS=true&requireTLS=true \
  -e DB_USER=krishimitra_user \
  -e DB_PASSWORD=YOUR_STRONG_PASSWORD_HERE \
  -e CORS_ALLOWED_ORIGINS=http://localhost:5173 \
  -e AI_API_KEY=your-key-here \
  krishimitra-backend
```

#### 1.5 Test the connection

```bash
# Use the new user
mysql -u krishimitra_user -p

# Should allow database access for krishimitra database
USE krishimitra;

# Try these queries (should work):
SELECT * FROM crop_reports LIMIT 1;
DELETE FROM crop_reports WHERE report_id = 1;  # Should work
DROP TABLE crop_reports;                        # Should FAIL with permission denied

-- Exit
exit;
```

✅ **Done!** Database now uses a dedicated user with minimal privileges.

---

## ✅ Item 3 - Secure AI API Key

### ⚠️ Current Problem
- API key stored in `backend/src/main/resources/ai.properties`
- If you share/deploy the WAR, API key is visible to anyone
- Anyone with WAR access can call your AI provider and charge your account

### ✨ Target State
- API key injected from environment variable
- No hardcoded keys in source code
- Keys managed securely in deployment environment

---

### Implementation Steps

#### 3.1 Prepare backend to read from environment

Edit `backend/src/main/resources/ai.properties` and remove the key:

```properties
# Delete this:
AI_API_KEY=ark-275e89ee-2fde-4f6f-83e0-980cfbc52a0f-5e2c0b

# Keep these (optional if you have env vars anyway)
AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
AI_MODEL=seed-2-0-lite-260428
```

The backend code (`AiAssistantServlet.java`) will read from these env vars:
- `AI_API_KEY`
- `AI_API_URL`
- `AI_MODEL`

#### 3.2 Set environment variable (Docker)
```bash
docker run -d --name krishimitra-backend \
  -p 8080:8080 \
  -e AI_API_KEY=ark-275e89ee-2fde-4f6f-83e0-980cfbc52a0f-5e2c0b \
  -e AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions \
  -e AI_MODEL=seed-2-0-lite-260428 \
  -e AI_CREDENTIALS_STORAGE=file \
  krishimitra-backend
```

#### 3.3 Set environment variable (Railway/Cloud)
If deploying to Railway.app through app settings, add these environment variables:
- **AI_API_KEY**: `ark-275e89ee-2fde-4f6f-83e0-980cfbc52a0f-5e2c0b`
- **AI_API_URL**: `https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions`
- **AI_MODEL**: `seed-2-0-lite-260428`

#### 3.4 Verify security

```bash
# Check that the file does NOT contain the API key
cat backend/src/main/resources/ai.properties | grep "AI_API_KEY"

# Should show empty or missing, let file list only keys you want visible
```

Then verify the backend loads it from env:

```bash
# Start container and check environment
docker run --rm -e AI_API_KEY=your-key-here krishimitra-backend env | grep "AI_API"

# Should output:
# AI_API_KEY=your-key-here
# AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
# AI_MODEL=seed-2-0-lite-260428
```

✅ **Done!** AI key is now injected from environment, not stored in the WAR.

---

## ✅ Item 4 - Persistent Audit Log Storage

### ⚠️ Current Problem
- Audit logs written to `System.err` (server console)
- Console logs often lost when:
  - Server auto-rotates/clears
  - Docker container stops
  - Logs stream to stdout which may not be persisted
- Can't search historical audit entries

### ✨ Target State
- Audit logs written to file with rotation
- Example: `/var/log/krishimitra/audit.log`
- 7-day retention with rotation (or use log rotation settings)
- Duration: 90 days for compliance

---

### Implementation Steps

#### 4.1 Create directory structure (on host)

```bash
# Create audit log directory (Linux)
sudo mkdir -p /var/log/krishimitra

# Allow webapp to write to this directory
sudo chown -R tomcat:tomcat /var/log/krishimitra
sudo chmod 775 /var/log/krishimitra

# On Windows (if deploying to WSL or Docker host)
mkdir -p /var/log/krishimitra
```

#### 4.2 Update Docker volume mount

Edit `backend/docker-compose.yml` and add:

```yaml
services:
  backend:
    # ... other config unchanged ...
    volumes:
      - ./media:/var/lib/krishimitra/media
      - ./logs:/var/log/krishimitra  # Add this line
      - backend_logs:/var/log/tomcat  # Optional: for Tomcat logs

volumes:
  backend_logs:
```

#### 4.3 Update backend `AuditLogger.java`

Modify imports and write method to use file:

```java
// backend/src/main/java/com/cropdisease/config/AuditLogger.java

import java.io.FileWriter;
import java.io.IOException;
import java.io.PrintWriter;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class AuditLogger {

    private static final String AUDIT_DIR = "/var/log/krishimitra/audit.log";
    private static final int BACKUP_DAYS = 90;
    private static final ExecutorService executor = Executors.newSingleThreadExecutor();

    // Prevents multiple threads writing at the same time
    private static final Object lock = new Object();

    private AuditLogger() {
    }

    public static void log(
            long userId,
            String action,
            String resourceType,
            long resourceId,
            String ipAddress,
            String userAgent,
            String details
    ) {
        executor.submit(() -> writeLogInternal(
                userId, action, resourceType, resourceId,
                ipAddress, userAgent, details
        ));
    }

    private static void writeLogInternal(
            long userId,
            String action,
            String resourceType,
            long resourceId,
            String ipAddress,
            String userAgent,
            String details
    ) {
        synchronized (lock) {
            try {
                String logLine = formatLogEntry(
                        userId, action, resourceType, resourceId,
                        ipAddress, userAgent, details
                );
                Files.write(Paths.get(AUDIT_DIR), logLine.getBytes(), java.nio.file.StandardOpenOption.CREATE, java.nio.file.StandardOpenOption.APPEND);
            } catch (IOException e) {
                System.err.println("[AUDIT-ERROR] Failed to write audit log: " + e.getMessage());
            }
        }
    }

    private static String formatLogEntry(
            long userId,
            String action,
            String resourceType,
            long resourceId,
            String ipAddress,
            String userAgent,
            String details
    ) {
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss.SSS");
        String timestamp = LocalDateTime.now().format(formatter);
        String detailedDetails = details != null ? details.replace("\n", " ") : "";

        return String.format("[%s] userId=%d, action=%s, resourceType=%s, resourceId=%d, ip=%s, ua=%s, details=%s",
                timestamp, userId, action, resourceType, resourceId, ipAddress, truncate(userAgent, 255), detailedDetails);
    }

    private static String truncate(String input, int maxLength) {
        if (input == null) return "null";
        if (input.length() > maxLength) {
            return input.substring(0, maxLength);
        }
        return input;
    }

    // Optional: Archive old logs (run daily with cron)
    public static void archiveOldLogs() {
        // Implementation: Copy audit.log to audit.log.YYYY-MM-DD
        // Keep only the last BACKUP_DAYS days
    }
}
```

#### 4.4 Update Docker configuration

Make sure the backend container can write to `/var/log/krishimitra/`:

Edit `backend/Dockerfile`:

```dockerfile
# Change user from root to tomcat (default)
USER root

# Create log directory and set permissions
RUN mkdir -p /var/log/krishimitra && \
    chown -R tomcat:tomcat /var/log/krishimitra && \
    chmod 775 /var/log/krishimitra

USER tomcat
```

Or mount volume differently:

```yaml
volumes:
  - ./backend/logs:/var/log/krishimitra
  - ./media:/var/lib/krishimitra/media
```

#### 4.5 Enable log rotation (optional but recommended)

Create a file `.ruby` cron config or use logrotate:

**For logrotate** (Linux):
```bash
# Add to /etc/logrotate.d/krishimitra
/var/log/krishimitra/audit.log {
    daily
    rotate 7
    compress
    missingok
    notifempty
    create 0664 tomcat tomcat
}
```

**For `.ruby` cron inside Docker**:
```bash
# Run daily: 00:00 (archive old logs, keep 90 days)
0 0 * * * /bin/bash -c "date -d '90 days ago' +'%Y-%m-%d' > /var/log/krishimitra/.logs_keep_until"
```

#### 4.6 Test the audit log

```bash
# Start backend
docker run -d --name krishimitra-backend \
  -p 8080:8080 \
  -e AI_API_KEY=your-key-here \
  krishimitra-backend

# Test account deletion (which writes audit log)
curl -X DELETE \
  -H "Cookie: JSESSIONID=..." \
  http://localhost:8080/crop-disease-backend/api/auth/account \
  -d '{"currentPassword":"test123"}'

# Check the audit log file
docker exec krishimitra-backend cat /var/log/krishimitra/audit.log | tail -20
```

You should see entries like:
```text
[2026-12-15 17:30:10.123] userId=123, action=DELETE_ACCOUNT, resourceType=users, resourceId=123, ip=127.0.0.1, ua=Mozilla/5.0..., details=Account permanently deleted
```

✅ **Done!** Audit logs now persist to file within server container.

---

## 📋 Final Verification Checklist

After completing all items, run these tests:

```bash
# 1. Test MySQL user permissions
mysql -u krishimitra_user -p
# Try: DROP TABLE users, should fail with "ERROR 1142"

# 2. Test AI API key is NOT in WAR
jar tf backend/target/crop-disease-backend.war | grep "ai.properties"
# AND: Should show file content, verify AI_API_KEY not present

# 3. Docker compose mounts audit logs
docker inspect krishimitra-backend | grep -A 10 "Mounts"
# Should show: "/var/log/krishimitra"

# 4. Generate test audit entry
curl -X DELETE http://localhost:8080/crop-disease-backend/api/auth/account \
  -H "Cookie: JSESSIONID=$SESSION_ID" \
  -d '{"currentPassword":"test123"}'

# 5. View audit log
docker exec krishimitra-backend cat /var/log/krishimitra/audit.log | tail
```

---

## 📦 Files Modified Summary

| File | Change |
|------|--------|
| `backend/schema.sql` | Add `krishimitra_user` user creation (new) |
| `backend/docker-compose.yml` | Add environment variables and volume mounts (modify) |
| `backend/Dockerfile` | Create `/var/log/krishimitra` directory (modify) |
| `backend/src/main/resources/db.properties` | Set `db.user` and `db.password` (modify) |
| `backend/src/main/resources/ai.properties` | Remove `AI_API_KEY` hardcoded value (modify) |
| `backend/src/main/java/com/cropdisease/config/AuditLogger.java` | Write to file instead of `System.err` (modify) |
| `backend/META-INF/context.xml` | Update database URL with `useTLS=true` (modify) |

---

## 🚀 Deployment Order

1. **Database and user setup first**
   ```bash
   mysql -u root -p Backend/schema.sql
   mysql -u root -p -e "CREATE USER 'krishimitra_user'@'localhost' IDENTIFIED BY 'YOUR_PASSWORD'; GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'krishimitra_user'@'localhost'; FLUSH PRIVILEGES;"
   ```

2. **Build WAR file**
   ```bash
   cd backend
   mvn clean package -DskipTests
   ```

3. **Update configuration files** (see table above)

4. **Start services with new settings**
   ```bash
   docker-compose -f backend/docker-compose.yml up start
   ```

5. **Run final verification tests**

✅ **Now your backend is production-ready!** 🎉
