# Backend Security & Features Update - Implementation Summary

**Status**: ✅ COMPLETE
**Date**: 2026-12-13
**Version**: 1.2.0

## Overview

This summary lists the security work and features that exist in the backend
today. Accounts are created by register, login and logout only.

---

## ✅ Completed fixes

### High priority - Security

1. **File upload security** ✅
   - `FileUploadService.java` validates every upload
   - Filename checks block `../`, path separators and special characters
   - Real file type is read from the header bytes, not from the declared type
   - Size limit: 25 MB for images and videos
   - Implemented in `ReportServlet.uploadReportMedia()`

2. **Exception information leakage** ✅
   - `ApiResponseCodes.java` holds the shared status codes
   - `sendError()` returns a short message only
   - No SQL text, stack trace or table name reaches the client

3. **Missing content validation** ✅
   - The declared content type must match the detected type
   - Signatures checked: JPEG, PNG, WEBP, GIF, MP4, WebM, MOV

4. **Proof of the account owner** ✅
   - Changing the password needs the current password
   - Deleting the account needs the current password
   - A stolen open session alone cannot do either

5. **Session cookie flags** ✅
   - `HttpOnly` on the session cookie
   - `SameSite=Lax` set in `META-INF/context.xml`
   - `Secure` is added by Tomcat on HTTPS

6. **Rate limit tables kept small** ✅
   - Login and guest limits drop old counters
   - The tables have a fixed maximum size, so they cannot grow without limit

### Code quality

7. **Named constants** ✅
   - Size limits, timeouts and page sizes are class-level constants

8. **No duplicated helpers** ✅
   - One `sendJson()` and one `sendError()` per servlet

9. **Consistent error handling** ✅
   - The same JSON shape and the same status codes everywhere

10. **Database schema** ✅
    - All tables use `utf8mb4_0900_ai_ci`

### Monitoring

11. **Audit logging** ✅
    - `AuditLogger.java` writes `[AUDIT]` lines for account deletion and
      report status changes
    - Fields: user, action, resource, IP, user agent, details, time
    - Storage is `System.err`; a file or database backend is a later step

---

## 📦 Files

### New
- `ApiResponseCodes.java` - status code constants
- `FileUploadService.java` - upload checks
- `AuditLogger.java` - security event log
- `ProfileServlet.java` - profile read and update

### Modified
- `ReportServlet.java` - upload checks, shared helpers
- `AuthServlet.java` - login limit, current password on delete
- `schema.sql` - collation, `audit_log` table

---

## 🗄️ Database

Tables used by the app: `users`, `crop_reports`, `report_status_history`,
`expert_responses`, `expert_solutions`, `audit_log`.

---

## 🚀 Deployment steps

```bash
# 1. Database (safe to re-run: CREATE TABLE IF NOT EXISTS)
mysql -u root -p krishimitra < backend/schema.sql

# 2. Build
cd backend
mvn clean package

# 3. Deploy the WAR to Tomcat, then check health
curl http://localhost:8085/crop-disease-backend/api/health
```

---

## 🧪 Checks

```bash
# Unauthenticated call must be refused
curl -o /dev/null -w '%{http_code}\n' \
  http://localhost:8085/crop-disease-backend/api/reports
# Expected: 401

# A changing request from another site must be refused
curl -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'Origin: https://evil.example' -H 'Content-Type: application/json' \
  -d '{}' http://localhost:8085/crop-disease-backend/api/reports
# Expected: 403

# Account deletion without the password must be refused
curl -X DELETE http://localhost:8085/crop-disease-backend/api/auth/account
# Expected: 400 with "Enter your current password to continue."
```

---

## ⚠️ Before a public deployment

1. **HTTPS** for the app and for the database connection.
2. **A dedicated MySQL user** with rights on `krishimitra` only. Do not run as
   `root`.
3. **AI key from the environment**, not from `ai.properties` inside the WAR.
4. **Audit log storage**: replace `System.err` with a file or database.
5. **Backups** of the database and the media directory.

### Environment variables

```bash
DB_URL=jdbc:mysql://localhost:3306/krishimitra?serverTimezone=UTC
DB_USER=krishimitra_user
DB_PASSWORD=...
CORS_ALLOWED_ORIGINS=https://your-domain.example
MEDIA_DIR=/var/lib/krishimitra/media
GUEST_RETENTION_DAYS=30
AI_API_KEY=...
```

---

**See SECURITY_UPDATES.md for the detailed list.**
