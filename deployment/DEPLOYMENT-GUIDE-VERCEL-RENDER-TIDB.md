# 🚀 KrishiMitra - Deployment Guide (Vercel + Render + TiDB Cloud)

**Date:** 2026-12-15
**Frontend:** Vercel or Netlify (free static hosting)
**Backend:** Render (free Tomcat 11 web service)
**Database:** TiDB Cloud Starter (free 5 GiB MySQL-compatible)

---

## 📦 What You Get
- ✅ Frontend: Static files served worldwide in seconds
- ✅ Backend: 512 MB RAM, 750 hours/month free (CPU-based)
- ✅ Database: 5 GiB per instance, MySQL-compatible, no credit card
- ✅ Free SSL certificates (auto-issued by platforms)

---

## Architecture Diagram

```
User Browser → Vercel (http://your-app.vercel.app) → Render (http://your-app.onrender.com) → TiDB Cloud (crash-mitra-db.up.railway.app) [MySQL]
                                           ↑
                                           | CORS: http://your-app.vercel.app
```

**Key Points:**
- Frontend and Backend are **same domain** for easier cookies
- CORS headers allow frontend on Vercel to call backend on Render
- Database is MySQL-compatible (TiDB uses MySQL protocol)

---

## 🛠️ Step-by-Step Deployment

### Phase 1: Prepare Backend (Fix HIGHER PRIORITY Items First)

#### 1.1 Create dedicated MySQL user

```sql
-- Connect to TiDB Cloud via their web console or CLI
CREATE USER 'krishimitra_user'@'%' IDENTIFIED BY 'YOUR_STRONG_PASSWORD_HERE';

-- Grant only necessary permissions (TiDB uses % for any host)
GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'krishimitra_user'@'%';

-- Apply changes
FLUSH PRIVILEGES;
```

#### 1.2 Create database

```sql
-- If not created yet
CREATE DATABASE IF NOT EXISTS krishimitra
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
```

#### 1.3 Update backend config for TiDB

Edit `backend/src/main/resources/db.properties`:
```properties
db.url=jdbc:mysql://crash-mitra-db.up.railway.app:3306/krishimitra?useTLS=true&requireTLS=true&serverTimezone=UTC
db.user=krishimitra_user
db.password=YOUR_STRONG_PASSWORD_HERE
```

Or better for Render (environment variable):
```properties
db.url=jdbc:mysql://${TIDB_HOST}:3306/krishimitra?useTLS=true&requireTLS=true&serverTimezone=UTC
db.user=${TIDB_USER}
db.password=${TIDB_PASSWORD}
```

#### 1.4 Prepare Docker for Render

**Render requires:**
1. `Dockerfile` in backend folder ✓
2. Build command (Run Build) → `mvn clean package -DskipTests`
3. Start command → `catalina.sh run`
4. Port → `8080`
5. Environment variables (see below)

Your `Dockerfile` is already correct!

#### 1.5 CI/CD Settings for Render

In Render dashboard:
```
Environment Variables:
  TIDB_HOST=crash-mitra-db.up.railway.app
  TIDB_USER=krishimitra_user
  TIDB_PASSWORD=YOUR_STRONG_PASSWORD_HERE
  DB_POOL_SIZE=10
  CORS_ALLOWED_ORIGINS=https://your-app.vercel.app
  MEDIA_DIR=/var/lib/krishimitra/media
  AI_API_KEY=  ← Leave empty or set placeholder
  AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
  AI_MODEL=seed-2-0-lite-260428
```

---

### Phase 2: Prepare Frontend for Vercel

#### 2.1 Build frontend

```bash
cd frontend
npm install
npm run build
```

Verify build succeeds:
```bash
ls -la dist/
# Should show: index.html, assets/, favicon.ico, etc.
```

#### 2.2 Enable CORS for production

Edit `frontend/.env`:
```bash
VITE_API_BASE_URL=https://your-app.onrender.com/api
# Or if backend and frontend share subdomain:
# VITE_API_BASE_URL=
```

Or in `frontend/src/main.jsx` (if setting API URL dynamically):
```javascript
// Before import
const API_BASE_URL = window.location.hostname.includes('vercel.app')
  ? ''
  : 'http://localhost:8080/api';
```

#### 2.3 Deploy to Vercel

**Option A: Import project (Recommended)**
```bash
# 1. Push code to GitHub first
git add .
git commit -m "Prepare for deployment"
git push origin main

# 2. Go to https://vercel.com/new/import
# 3. Import repo: jasdroid-cpp/Crop-disease-report-portal

# 4. Vercel auto-detects Vite project
# 5. Add build command: npm run build
# 6. Add output directory: dist
# 7. Click "Deploy"
```

**Option B: Deploy locally then push to Vercel**
```bash
# Build frontend
cd frontend
npm run build

# Upload to Vercel CLI
cd ..
npx vercel --prod --version=1.0.0
```

---

### Phase 3: Deploy Backend to Render

#### 3.1 Push WAR to GitHub

```bash
git add .
git commit -m "Prepare backend for Render deployment"
git push origin main
```

#### 3.2 Create web service on Render

1. Log in to https://dashboard.render.com/
2. Click **"New +"** → **"Web Service"**
3. Connect your GitHub repository
4. Choose branch: `main`
5. **Root Directory:** `backend`
6. **Build Command:** `mvn clean package -DskipTests`
7. **Start Command:** `catalina.sh run`
8. **Instance Type:** `Free` (512 MB RAM)
9. **Port:** `8080`
10. **Environment Variables** (See Phase 1.5)
11. Click **"Create Web Service"**

#### 3.3 Wait for deployment (~2-3 minutes)

Render will:
1. Pull the code
2. Build Docker image
3. Deploy WAR to Tomcat
4. Start backend

**Health check:** http://your-app.onrender.com/api/health
- Returns: `{"status":"success","database":"connected"}` when backend is healthy

#### 3.4 Database schema import

After backend starts successfully:

```bash
# Using TiDB CLI (if installed) or execute SQL file
# Option 1: Use phpMyAdmin (if you enable it)
# Option 2: Use TiDB Cloud SQL Editor

CREATE DATABASE IF NOT EXISTS krishimitra;
-- Re-run backend/schema.sql
```

Or simpler: **Backend will create tables on first run**

**TODO:** Fix `backend/src/main/resources/db.properties` to use environment variables (see Section 4).

---

### Phase 4: Configure Render-to-TiDB Connection

#### 4.1 Get TiDB connection details

For TiDB Cloud (Cloud Service Manager):
1. Go to **Cloud Service Manager**
2. Click on your TiDB cluster
3. Click **Connect**
4. Get **Endpoint** (e.g., `crash-mitra-db.up.railway.app:3306`)
5. Copy **Username** and **Password**

#### 4.2 Set Render environment variables

In Render dashboard → Settings → Environment Variables:

```bash
TIDB_HOST=crash-mitra-db.up.railway.app
TIDB_USER=krishimitra_user
TIDB_PASSWORD=YOUR TiDB PASSWORD HERE
DB_URL=jdbc:mysql://${TIDB_HOST}:3306/krishimitra?useTLS=true&requireTLS=true&serverTimezone=UTC
DB_USER=${TIDB_USER}
DB_PASSWORD=${TIDB_PASSWORD}
CORS_ALLOWED_ORIGINS=https://your-vercel-app.vercel.app
MEDIA_DIR=/var/lib/krishimitra/media
AI_API_KEY=
AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
AI_MODEL=seed-2-0-lite-260428
```

**RESTART** the Render web service after adding environment variables!

---

### Phase 5: Frontend-CORS Setup

#### 5.1 Update backend `CorsConfig.java`

Open `backend/src/main/java/com/cropdisease/config/CorsConfig.java`:

```java
// Add this function to get allowed origins
private Set<String> getAllowedOrigins() {
    // Read from environment OR use default localhost for testing
    String configured = System.getenv("CORS_ALLOWED_ORIGINS");

    if (configured == null || configured.isBlank()) {
        configured = System.getProperty("CORS_ALLOWED_ORIGINS");
    }

    if (configured == null || configured.isBlank()) {
        // Fallback for local development
        return Collections.singleton("http://localhost:5173");
    }

    Set<String> origins = new HashSet<>();
    Arrays.stream(configured.split(","))
        .map(String::trim)
        .filter(origin -> !origin.isEmpty())
        .forEach(origins::add);

    return origins;
}
```

This already exists in your `AuthServlet.java`! It should be working.

#### 5.2 Test frontend-backend integration

1. Open browser to Vercel frontend: `https://your-app.vercel.app`
2. Try to login/register
3. Check browser console for errors:
   ```
   If you see: "Access to fetch at 'source' from origin 'target' has been blocked by CORS policy"
   → Fix: Add correct CORS_ALLOWED_ORIGINS environment variable
   ```

---

## 🔒 Security Checklist (Must Complete Before Public Use)

### ✅ Completed on Render - Just Add:
1. ✅ Dedicated MySQL user on TiDB
2. ✅ TLS enabled on database connection (`useTLS=true`)
3. ✅ API key from environment (not hardcoded)
4. ⚠️ Database persistence for audit logs (optional)

### To Complete Later:
5. ⚠️ Remove `DIRECTORY LISTING` from TiDB (security risk)
6. ⚠️ Enable TiDB Cloud backup
7. ⚠️ Set TiDB resource limits (prevent accidental high costs)

---

## 📋 Environment Variables Reference

| Variable | Render Needs | TiDB Needs | Default Value |
|----------|-------------|------------|---------------|
| `TIDB_HOST` | ✅ Required | ✅ Required | `crash-mitra-db.up.railway.app` |
| `TIDB_USER` | ✅ Required | ✅ Created in Step 1.1 | `krishimitra_user` |
| `TIDB_PASSWORD` | ✅ Required | ✅ Set in Step 1.1 | - |
| `DB_URL` | ✅ Optional (computed) | ✅ Read by Java DB config | auto |
| `DB_USER` | ✅ Required | ✅ Read by Java DB config | `krishimitra_user` |
| `CORS_ALLOWED_ORIGINS` | ✅ Required | - | `http://localhost:5173` |
| `MEDIA_DIR` | ✅ Optional | ✅ Needs volume mount | `/var/lib/krishimitra/media` |
| `AI_API_KEY` | ✅ Optional | - | (empty for offline mode) |
| `DB_POOL_SIZE` | ✅ Optional | - | `10` |

---

## 🔐 TiDB Cloud Settings (Maximize Free Tier)

**In TiDB Cloud Dashboard:**
1. Click **"Settings"** → **"VPC"**
2. Keep **_"Clusters in VPC"_** for security fallback
3. Enable **_"Serverless Switch_"** for auto-scaling
4. Set **_"Compute"** to `xs` (1 vCPU, 2 GB RAM) for free tier:

   ```
   Start Small (5 GiB): 1 vCPU & 2 GB RAM
   ```

5. Set **_"Retention"** to automatic daily backups (90 days)
6. Enable **_"WebsSQL"_** for DB management (optional)

**In Render Dashboard:**
- Set **_"Instance Type"_** to `Free`
- Set **_"Max Memory"_** to `512 MB` (free tier cap)

---

## 🧪 Verification Steps

After all services deployed:

### Test 1: Frontend
```bash
curl https://your-app.vercel.app
# Should serve HTML
```

### Test 2: Backend Health
```bash
curl https://your-app.onrender.com/api/health
# Response:
# {"status":"success","database":"connected"}
```

### Test 3: Backend API
```bash
curl https://your-app.onrender.com/api/auth/me
# Response after login:
# {"success":true,"message":"Session active.","user":{...}}
```

### Test 4: Frontend API Calls
```bash
# From Vercel frontend
# 1. Open browser console
# 2. Click "Login"
# 3. Check if API calls go through without CORS errors
```

### Test 5: Database
```bash
# Connect to TiDB Cloud SQL Editor
USE krishimitra;
SELECT COUNT(*) FROM crop_reports;
SELECT COUNT(*) FROM users;
```

---

## 🚧 Troubleshooting

### Issue: Backend health check returns 503

**Cause:** Backend not connected to TiDB or building

**Fix:**
1. Check Render logs: https://dashboard.render.com/logs
2. Verify `DB_URL` environment variable is correct
3. Wait for TiDB cluster to be ready (~30 seconds)

### Issue: CORS errors in frontend

**Cause:** `CORS_ALLOWED_ORIGINS` not set correctly

**Fix:**
1. Add `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`
2. Restart Render backend
3. Clear browser cache

### Issue: Backend returns 502 Bad Gateway

**Cause:** Container crashed

**Fix:**
1. Check Render logs
2. Verify environment variables are set (missing env var prevents startup)
3. Ensure `DB_URL` doesn't have syntax errors

### Issue: Frontend loads but API calls fail

**Cause:** `VITE_API_BASE_URL` is `localhost` instead of production URL

**Fix:**
1. Check `.env` file contains `VITE_API_BASE_URL over `
2. Rebuild frontend: `npm run build`
3. Re-deploy to Vercel

---

## 💰 Cost Optimization

**Free Tier:**
- ✅ Vercel: 100GB bandwidth/month (includes markdown) + 6 build minutes
- ✅ Render: 750 hours/month (fair use policy)
- ✅ TiDB Cloud Starter: 5 GiB storage + 500M rows/month queries

**When You Pay:**
- Frontend: < $20/month (paid plan)
- Backend: < $5/month (compute)
- Database: < $10/month (upgrade if 5 GiB isn't enough)

**Estimated total: < $35/month (~₹2,900/month)**

---

## 📝 Summary Checklist

- [ ] Docker build WAR (local test)
- [ ] Create TiDB user & database
- [ ] Set TiDB environment variables (Host, User, Password)
- [ ] Push code to GitHub
- [ ] Create Render web service
- [ ] Configure Render environment variables
- [ ] Deploy frontend to Vercel
- [ ] Test health check (`/api/health`)
- [ ] Test API calls from frontend
- [ ] Verify database connectivity
- [ ] Test file upload (media)
- [ ] Test guest session creation
- [ ] Test AI assistant (optional)

---

## 🎉 Next Steps

After successful deployment:
1. Set up TiDB Cloud backups
2. Regular Render health checks
3. Monitor usage (TiDB storage upgrades when approaching 5 GiB)
4. **Complete migration checklist #1, #3, #4** (user creation, TLS, audit logs)

Good luck! 🚀
