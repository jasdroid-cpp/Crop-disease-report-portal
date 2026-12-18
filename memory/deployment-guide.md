---
name: deployment-guide
description: Complete deployment guide for Vercel + Render + TiDB Cloud
metadata:
  type: project
  project: krishimitra
  last_updated: 2026-12-15
---

**Architecture:**
- Frontend: Vercel (free static hosting)
- Backend: Render (free Tomcat 11 web service, build WAR from Dockerfile)
- Database: TiDB Cloud Starter (free 5 GiB MySQL-compatible)

**Key files:**
- Full guide: [[deployment/[DEPLOYMENT-GUIDE-VERCEL-RENDER-TIDB.md#deployment-guide]]

**Environment variables (Render):**
```
TIDB_HOST=crash-mitra-db.up.railway.app
TIDB_USER=krishimitra_user
TIDB_PASSWORD=YOUR TiDB PASSWORD
DB_URL=jdbc:mysql://${TIDB_HOST}:3306/krishimitra?useTLS=true&requireTLS=true&serverTimezone=UTC
CORS_ALLOWED_ORIGINS=https://your-app.vercel.app
MEDIA_DIR=/var/lib/krishimitra/media
AI_API_KEY=  ← Place holder, leave empty
```

**Critical steps:**
1. Create TiDB user manually
2. Set Render env vars (TIDB_HOST, USER, PASSWORD)
3. Build frontend (npm run build)
4. Deploy frontend to Vercel (auto-detected Vite)
5. Deploy backend to Render (Web Service with build:mvn clean package)
6. Test health check: https://your-app.onrender.com/api/health

**Frontend config:**
- `.env`: `VITE_API_BASE_URL=https://your-app.onrender.com/api`
- OR in code: `VITE_API_BASE_URL` can be set dynamically

**CORS setup:** Already implemented (check AuthServlet.java)

**Cost:** < $35/month (Vercel free, Render 750hrs/month, TiDB 5 GiB)
