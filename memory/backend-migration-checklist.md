---
name: backend-migration-checklist
description: Guide for production-ready backend improvements
metadata:
  type: project
  project: krishimitra-backend
  status: active
  last_updated: 2026-12-15
---

**Why:** Backend needs 4 security improvements before production deployment

**What was done:** Created comprehensive checklist for items #1, #3, #4

**Links:**
- Full checklist: [[backend-migration-checklist/#migration-checklist]](#migration-checklist)
- MIGRATION_CHECKLIST.md file

**Key files to modify:**
1. `backend/schema.sql` - Create dedicated MySQL user
2. `backend/docker-compose.yml` - Add .env vars and volume mounts
3. `backend/Dockerfile` - Create audit log directory for container
4. `backend/src/main/resources/db.properties` - Set db.user/db.password
5. `backend/src/main/resources/ai.properties` - Remove hardcoded AI_API_KEY
6. `backend/src/main/java/com/cropdisease/config/AuditLogger.java` - Write to file instead of System.err
7. `backend/META-INF/context.xml` - Enable TLS for database connection

**Item #2 explanation:** Database connection encryption changes `useSSL=false` to `useTLS=true&requireTLS=true` to encrypt traffic between backend and MySQL database.

**Next steps:** Follow the checklist step-by-step, run verification tests, deploy to Railway/app whichever target platform.
