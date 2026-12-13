# KrishiMitra Backend Security Notes

**Date**: 2026-12-13
**Version**: 1.2.0

## Summary

The backend supports register, login, logout, profile view and update, crop
reports and the AI assistant.

## 🛡️ Security measures in place

### 1. File uploads
**Risk**: a fake file name or a fake content type can trick the server.

**Fix** (`FileUploadService.java`):
- File name must match `[a-zA-Z0-9._-]+`; path separators are refused
- Name length limit: 255 characters
- Real type is detected from the first bytes of the file
- Declared type must equal the detected type
- Size limit: 25 MB, also enforced by `@MultipartConfig`
- Files are saved under a random 32-character name, so `../` cannot reach
  another folder
- Files are served with the stored type and `X-Content-Type-Options: nosniff`
- SVG and HTML are not accepted

### 2. Error messages
**Risk**: a database error told the client too much.

**Fix**:
- `ApiResponseCodes.java` holds the status codes
- `sendError()` sends a short message only
- SQL text and stack traces stay in the server log

### 3. Account owner checks
**Risk**: an open session on a shared machine was enough to change the
password or delete the account.

**Fix**:
- `PUT /api/profile/me` with a new password needs `currentPassword`
- `DELETE /api/auth/account` needs `currentPassword`
- The password is checked with BCrypt against the saved hash
- A wrong password returns 400 and changes nothing

### 4. Session cookie
**Risk**: a page script could read the session, or another site could send it.

**Fix** (`META-INF/context.xml`):
- `HttpOnly` on the session cookie (Tomcat default)
- `SameSite=Lax` through the `CookieProcessor` setting
- `Secure` is added by Tomcat when the request arrives over HTTPS

A servlet filter cannot change this cookie, because the container writes it
directly. The setting must stay in `context.xml`.

### 5. Cross-site requests
**Risk**: another site sends a changing request with the user's cookie.

**Fix** (`CsrfGuard.java`):
- A changing request is refused when its Origin or Referer points to another
  host
- Allowed origins come from `CORS_ALLOWED_ORIGINS`

### 6. Rate limits
**Risk**: password guessing, and free guest accounts, cost the server work.

**Fix**:
- Login: 10 tries per 5 minutes per address
- Guest and register: 10 per 5 minutes per address
- AI chat: 15 questions per minute per user, 5 for guests
- The tables drop old counters and have a fixed maximum size, so memory
  stays flat under a flood of different addresses

### 7. Passwords
- Stored only as BCrypt hashes (cost 12)
- Never returned by the API
- Never written to a log

### 8. SQL
- Every query uses `?` placeholders
- The only built SQL text joins `?` placeholders, never user text
- `LIMIT` and `OFFSET` are bound as numbers

### 9. Access control
- Reports and media are read with `report_id` **and** `user_id`
- A user who asks for another user's report gets 404
- Registration accepts only `farmer` or `user`; no self-made admin

### 10. Audit log
`AuditLogger.java` writes one `[AUDIT]` line for account deletion and report
status changes: user, action, resource, IP, user agent, details, time.

---

## 📊 Database

| Table | Purpose |
|-------|---------|
| `users` | accounts, BCrypt hashes |
| `crop_reports` | reports; media as a file name |
| `report_status_history` | status changes |
| `expert_responses`, `expert_solutions` | expert answers |
| `audit_log` | security events |

`schema.sql` uses `CREATE TABLE IF NOT EXISTS`, so it is safe to re-run.

---

## 🧪 Checks

```bash
# 1. Unauthenticated read
curl -o /dev/null -w '%{http_code}\n' \
  http://localhost:8085/crop-disease-backend/api/reports
# 401

# 2. Changing request from another site
curl -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'Origin: https://evil.example' -H 'Content-Type: application/json' \
  -d '{}' http://localhost:8085/crop-disease-backend/api/reports
# 403

# 3. Cookie flags (guest login sets a session cookie)
curl -s -D - -o /dev/null -X POST \
  -H 'Origin: http://localhost:5173' \
  http://localhost:8085/crop-disease-backend/api/auth/guest | grep -i set-cookie
# HttpOnly and SameSite=Lax must be present

# 4. Delete without the password (after login, with the cookie)
# 400 with "Enter your current password to continue."
```

---

## ⚠️ Known gaps (not fixed)

1. **MySQL user is `root`.** Make a user with rights on `krishimitra` only.
2. **AI key in `ai.properties`** inside the WAR. Set `AI_API_KEY` as an
   environment variable instead when the WAR may be shared.
3. **No email check at sign-up**, and the password rule is only 8 characters.
4. **The database connection is not encrypted** on localhost
   (`useSSL=false`). Enable TLS for a remote database.
5. **Audit log goes to `System.err`.** Add a file or database backend.

---

## 📞 Troubleshooting

1. `[AUDIT]` lines show the security events.
2. `[AUDIT-ERROR]` lines show audit writer problems.
3. SQL problems are in the Tomcat log, not in the API reply.
4. `/api/health` reports the database state.

**Status**: good for a demo. Fix the gaps above before public use.
