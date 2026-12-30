# 🚀 KrishiMitra - Deployment Guide (Vercel + Render + TiDB Cloud)

**Date:** 2026-12-28 (Updated to fix key deployment blockers)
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

## 🏗️ Architecture

### Two Deployment Strategies

#### **Option A (Recommended - Same Domain)**
- Frontend: `https://your-app.vercel.app`
- Backend: `https://your-app.vercel.app` (proxy /api to backend via Vercel)
- Database: TiDB Cloud
- **Pros:** Cookies work with Lax, no CORS errors, simpler config
- **Cons:** Backend on Vercel requires Vercel functions or rewrite

#### **Option B (Separate Domains)**
- Frontend: `https://your-app.vercel.app`
- Backend: `https://your-app-backend.onrender.com`
- Database: TiDB Cloud
- **Pros:** Backend on Render (already set up)
- **Cons:** Need SameSite=None cookies, CORS setup, more complex config

---

## ⚠️ Fixed Issues (Applied to Codebase)

**These fixes are already in the code:**
1. ✅ Frontend creates `vercel.json` rewrite rule (Fix A)
2. ✅ Backend `META-INF/context.xml` set to `SameSite=None` (Fix B)
3. ✅ `db.properties` file created with env var support
4. ✅ `db.properties.example` file added

**The guide below works with BOTH options** - use Option A or B as desired.

---

## 🛠️ Required Database Setup (Do First)

The backend **does NOT create tables automatically**. You must import the schema manually.

### Step 1: Create TiDB database and user

⚠️ **IMPORTANT:** TiDB Cloud usernames MUST start with a cluster-specific prefix
(e.g., `yFJAKJMQqWXk1tX.` - your cluster's prefix).

The actual username in TiDB Cloud has this format:
```
{CLUSTER_PREFIX}.{YOUR_USERNAME}
```
Example: `yFJAKJMQqWXk1tX.krishimitra_user`

#### Option A: Use TiDB Cloud SQL Editor (Recommended)

```sql
-- Connect to TiDB Cloud SQL Editor at dashboard.tidbcloud.com

-- Create database
CREATE DATABASE IF NOT EXISTS krishimitra
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

-- The TiDB Cloud console will show you how to create users
-- Usually you select the cluster → Users → "Add user"
-- Enter username: krishimitra_user (backend will add the prefix automatically)
-- Enter password: YOUR_STRONG_PASSWORD_HERE
```

#### Option B: Manual SQL (supports cluster prefix)

```sql
-- Connect via TiDB Cloud CLI or MySQL client
-- Replace YOUR_CLUSTER_PREFIX with your actual prefix

-- Create user WITH prefix format (TiDB enforced): {prefix}.{username}
CREATE USER IF NOT EXISTS 'yFJAKJMQqWXk1tX.krishimitra_user'@'%'
  IDENTIFIED BY 'YOUR_STRONG_PASSWORD_HERE';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON krishimitra.* TO 'yFJAKJMQqWXk1tX.krishimitra_user'@'%';

-- Apply changes
FLUSH PRIVILEGES;
```

**Then create the database:**
```sql
-- Connect to your TiDB cluster first
USE krishimitra;

-- If not created in previous step:
CREATE DATABASE IF NOT EXISTS krishimitra
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

FLUSH PRIVILEGES;
```

### Step 2: Import schema

```bash
# Option 1: Use TiDB Cloud SQL Editor
#   1. Go to TiDB Cloud Dashboard → SQL Editor
#   2. Create new query
#   3. Copy contents from: backend/schema.sql
#   4. Execute

# Option 2: Use command line
cd backend
mysql -h crish-mitra-db.up.railway.app -u krishimitra_user -p < schema.sql
```

### Step 3: Verify tables created

```sql
USE krishimitra;

-- Should return table names
SHOW TABLES;

-- Verify user table
SELECT COUNT(*) FROM users;  -- Should be 0 after fresh import

-- Verify crop_reports table
SELECT COUNT(*) FROM crop_reports;  -- Should be 0 after fresh import
```

---

## 🛠️ Step-by-Step Deployment

### Phase 1: Prepare Backend

#### 1.1 Push code to GitHub

```bash
cd backend
# db.properties and db.properties.example are now in the repo
git add .
git commit -m "Fix backend config for deployment"
git push origin main
```

#### 1.2 Verify Docker image for Render

Render requires the WAR file. Your `Dockerfile` is already correct.

**Quick local test:**
```bash
cd backend
docker build -t crop-disease-backend .
docker run -p 8080:8080 crop-disease-backend
# Should start on port 8080
```

#### 1.3 Render Environment Variables

⚠️ **CRITICAL:** For TiDB Cloud, use `TIDB_USERNAME` (includes cluster prefix) instead of `TIDB_USER`.

In Render dashboard → Web Service → **Environment Variables**:

```bash
# Database
TIDB_HOST=crash-mitra-db.up.railway.app
TIDB_USERNAME=yFJAKJMQqWXk1tX.krishimitra_user    # MUST include cluster prefix
TIDB_PASSWORD=YOUR_TIDB_PASSWORD_HERE

# Tomcat (Required for reverse proxy)
CORS_ALLOWED_ORIGINS=https://your-app.vercel.app

# Application
MEDIA_DIR=/var/lib/krishimitra/media
AI_API_KEY=
AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
AI_MODEL=seed-2-0-lite-260428
```

**⚠️ Critical:** Set `CORS_ALLOWED_ORIGINS` to your frontend URL (needed for CSRF protection)

#### 1.4 Render Web Service Settings

- **Root Directory:** `backend`
- **Build Command:** `mvn clean package -DskipTests`
- **Start Command:** `catalina.sh run`
- **Port:** `8080`

---

### Phase 2: Prepare Frontend

#### 2.1 Verify env file

Create/update `frontend/.env`:

```bash
# Option A: Use full backend URL (for Option B)
VITE_API_BASE_URL=https://your-app-backend.onrender.com/api

# Option A Alternative: Empty string (for Option A, using Vercel rewrite)
# VITE_API_BASE_URL=
```

#### 2.2 Test build locally

```bash
cd frontend
npm install
npm run build
ls -la dist/

# Should show: index.html, assets/, favicon.ico, etc.
```

#### 2.3 Deploy to Vercel

**Option A: Via GitHub Import (Recommended)**
```bash
# 1. Push frontend changes to GitHub
git add .
git commit -m "Add vercel.json and frontend env config"
git push

# 2. Go to https://vercel.com/new/import
# 3. Select repo: jasdroid-cpp/Crop-disease-report-portal
# 4. Vercel auto-detects Vite project
# 5. Build command: npm run build
# 6. Output directory: dist
# 7. Click "Deploy"
```

**Option B: Direct CLI Deploy**
```bash
cd frontend
npm run build
cd ..
npx vercel --prod
```

#### 2.4 Verify Vercel rewrite (Fix A)

Check that `frontend/vercel.json` was created:
```bash
cat frontend/vercel.json

# Should show:
cat frontend/vercel.json
{
  "rewrites": [
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

This fixes SPA routing so `/disease` or any path redirects to `index.html`.

---

### Phase 3: Deploy Backend to Render

#### 3.1 Create Web Service

1. Go to https://dashboard.render.com/
2. Click **"New +"** → **"Web Service"**
3. Select GitHub repo
4. Branch: `main`
5. Root Directory: `backend`
6. Build Command: `mvn clean package -DskipTests`
7. Start Command: `catalina.sh run`
8. Port: `8080`

#### 3.2 Set Environment Variables

Copy from **Phase 1.3** above.

#### 3.3 Wait for Deployment

Render takes 2-3 minutes to:
1. Pull code
2. Build Docker image
3. Deploy WAR to Tomcat
4. Start backend

#### 3.4 Health Check (Corrected URL)

```bash
curl https://your-app-backend.onrender.com/crop-disease-backend/api/health
```

**Expected Response:**
```json
{"status":"success","database":"connected"}
```

**❌ WRONG URL (from old guide):**
```bash
# Does not exist:
curl https://your-app-backend.onrender.com/api/health
```

---

### Phase 4: Test Integration

#### 4.1 Test Frontend with Vercel Rewrite

```bash
# From browser
curl https://your-app.vercel.app/disease
# Should return HTML, not 404

curl https://your-app.vercel.app/login
# Should return HTML, not 404
```

#### 4.2 Test Backend API

```bash
# Get current session (will be 401 if not logged in)
curl https://your-app-backend.onrender.com/crop-disease-backend/api/auth/me

# Expected response:
# {"success":false,"message":"No active session."}
```

#### 4.3 Test Auth Flow

1. Open `https://your-app.vercel.app/login` in browser
2. Verify page loads (404 test passed)
3. Click "Login" with test credentials
4. Check browser console for no CORS errors
5. Verify session persists across page refresh (Fix B with SameSite=None)

---

## 🔧 Backend Config Details

### db.properties File (Fixed)

**File locations:**
- `backend/src/main/resources/db.properties` - **Active config**
- `backend/src/main/resources/db.properties.example` - Example template

**How it works:**
```properties
# Reads environment variables if set, otherwise uses defaults
db.url=jdbc:mysql://${TIDB_HOST:-crash-mitra-db.up.railway.app}:3306/krishimitra?useTLS=true&requireTLS=true&serverTimezone=UTC
db.user=${TIDB_USER:-krishimitra_user}
db.password=${TIDB_PASSWORD:-YOUR_STRONG_PASSWORD_HERE}
```

**Render will set `TIDB_HOST`, `TIDB_USER`, `TIDB_PASSWORD` as environment variables.**
**db.properties reads them automatically.**

### Cookie Settings (Fixed - Fix B)

**File:** `backend/src/main/webapp/META-INF/context.xml`

```xml
<Context>
  <!-- Trust proxy headers -->
  <Valve
      className="org.apache.catalina.valves.RemoteIpValve"
      protocolHeader="X-Forwarded-Proto"
      protocolHeaderHttpsValue="https" />

  <!-- Allow cookies across different domains (SameSite=None) -->
  <CookieProcessor
      className="org.apache.tomcat.util.http.Rfc6265CookieProcessor"
      sameSiteCookies="none" />
</Context>
```

**Why this is needed:**
- Vercel (`*.vercel.app`) and Render (`*.onrender.com`) are **different public suffixes**
- Browser blocks Lax cookies for cross-site requests
- SameSite=None + Secure allows cookies across domains

---

## 🔒 Security Checklist

### Required Before Public Use:

- [ ] ✅ Created dedicated TiDB user (not root)
- [ ] ✅ Set strong password for TiDB user
- [ ] ✅ TLS enabled (`useTLS=true`, `requireTLS=true`)
- [ ] ✅ API key in environment (not hardcoded)
- [ ] ❌ **Missing:** Remove DIRECTORY LISTING from TiDB (security risk)
- [ ] ❌ **Missing:** Enable TiDB Cloud backups
- [ ] ❌ **Missing:** Set TiDB resource limits

### Recommended Setup:

- [ ] Enable TiDB Cloud backup (auto daily to S3)
- [ ] Configure TiDB to reject logins from 0.0.0.0/0
- [ ] Enable TiDB firewall rules (VPC)
- [ ] Set TiDB max connections (limit free tier abuse)

---

## 🔐 TiDB Cloud Settings (Maximize Free Tier)

**In TiDB Cloud Dashboard:**

1. **Compute Settings:**
   ```
   Size: xs (1 vCPU, 2 GB RAM)
   Plural Configuration: Start Small 5 GiB storage
   ```

2. **Security:**
   ```
   VPC: Enable for production
   Blackhole Connections: Enable (reject external logins except VPC)
   ```

3. **Retention:**
   ```
   Automated Backups: Daily (90 days retention)
   ```

4. **Monitoring:**
   ```
   Enable metrics for Render alerts
   ```

**警告:** Keep within 5 GiB. TiDB bills for storage overage at $0.09/GB/month.

---

## 🧪 Verification Steps

### Test 1: Frontend Loads
```bash
curl -I https://your-app.vercel.app
# Should return 200 OK
```

### Test 2: SPA Routing Works (Fix A)
```bash
curl -I https://your-app.vercel.app/disease
# Should return 200 OK (not 404)

curl -I https://your-app.vercel.app/api/status
# Should return 200 OK (served by Vercel)
```

### Test 3: Backend Health (Corrected URL)
```bash
curl https://your-app-backend.onrender.com/crop-disease-backend/api/health
# Should return JSON with {"status":"success","database":"connected"}
```

### Test 4: Database Connection
```bash
# From TiDB SQL Editor or phpMyAdmin
USE krishimitra;
SELECT COUNT(*) FROM crop_reports;
SELECT COUNT(*) FROM users;
```

### Test 5: Auth Session
```bash
# After login via browser
# Check session cookie is sent:
curl -v https://your-app-backend.onrender.com/crop-disease-backend/api/auth/me
# Should include: Set-Cookie: JSESSIONID=...; Path=/; HttpOnly; Secure; SameSite=None
```

---

## 🚧 Troubleshooting

### Issue 1: Login fails with 401

**Cause:** SameSite cookie setting or CORS misconfiguration

**Fix:**
1. Verify `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`
2. Restart Render backend
3. Check backend logs for CORS errors
4. Verify `backend/src/main/webapp/META-INF/context.xml` has `sameSiteCookies="none"`

### Issue 2: Frontend returns 404 on any path (Fix A)

**Cause:** Vercel rewrite not configured

**Fix:**
```bash
# Verify vercel.json exists and has correct content
cat frontend/vercel.json
# Should show rewrite to "/index.html"

# Re-deploy to Vercel
cd frontend
npm run build
cd ..
npx vercel --prod
```

### Issue 3: Backend health check returns 404

**Cause:** Wrong health URL

**Fix:**
```bash
# ✅ CORRECT URL:
curl https://your-app-backend.onrender.com/crop-disease-backend/api/health

# ❌ WRONG URL (from old guide):
curl https://your-app-backend.onrender.com/api/health
```

### Issue 4: Database tables empty after deploy

**Cause:** Schema not imported

**Fix:**
```sql
-- Re-import schema from backend/schema.sql
USE krishimitra;
-- Copy contents from backend/schema.sql and execute
```

### Issue 5: Files lost on Render restart

**Cause:** MEDIA_DIR not persisted

**Fix:**
```bash
# In Render environment variables:
MEDIA_DIR=/tmp/krishimitra/media

# Or use Render's persistent disk (paid plan):
MEDIA_DIR=/opt/render/.cache/media
```

**⚠️ Limitation:** Render's free plan has no persistent disk. Files deleted on redeploy.
**Solution:** Use paid plan or object storage (AWS S3, Cloudflare R2).

### Issue 6: CORS error in browser console

**Cause:** Frontend URL not in `CORS_ALLOWED_ORIGINS`

**Fix:**
```bash
# Add environment variable:
CORS_ALLOWED_ORIGINS=https://your-app.vercel.app

# Restart Render backend
```

---

## 💰 Cost Optimization

### Free Tier Breakdown

| Service | Free Tier | Limit |
|---------|-----------|-------|
| **Vercel** | Pro Plan | 100GB bandwidth/month, 6 build minutes |
| **Render** | Free | 750 hours/month (512 MB RAM) |
| **TiDB Cloud** | Starter | 5 GiB storage + 500M rows/month |

### When You Pay

**If using 1 GB bandwidth/month on Vercel:** ~$2/month
**If using 100 hours/month on Render**: ~$7/month (500 hours free)
**If using TiDB within free tier**: $0
**If you upgrad Media Dir storage**: ~$0.09/GB/month

### Estimated Monthly Cost
- **Free tier (5 GiB + 100GB + 750h):** **$0**
- **Paid tier (10 GB bandwidth, 10 GB TiDB storage, Render paid):** **$15-25/month (~₹1,200-2,500)**

### Cost Protect Tips

- [ ] Set TiDB storage limit to prevent overage
- [ ] Enable TiDB bufferpool.disable_flush=1 (reduce write cost)
- [ ] Use TiDB Cloud autoscaler only when needed
- [ ] Monitor Render CPU usage (alert for >80%)

---

## 📋 Deployment Checklist

### Database Setup (Do First)
- [ ] Create TiDB user with strong password
- [ ] Create `krishimitra` database
- [ ] Import `backend/schema.sql`

### Backend Configuration
- [ ] Verify `backend/src/main/webapp/META-INF/context.xml` (SameSite=None)
- [ ] Verify `backend/src/main/resources/db.properties` exists
- [ ] Set Render environment variables (TIDB_HOST, TIDB_USER, TIDB_PASSWORD)
- [ ] Set `CORS_ALLOWED_ORIGINS` for CSRF protection
- [ ] Set `MEDIA_DIR` for file uploads
- [ ] Push updated code to GitHub

### Frontend Configuration
- [ ] Create/verify `frontend/.env` with `VITE_API_BASE_URL`
- [ ] Create `frontend/vercel.json` with rewrite rule
- [ ] Test `npm run build` locally
- [ ] Deploy to Vercel via GitHub import or CLI
- [ ] Verify SPA routing works (Should return HTML, not 404)

### Backend Deployment
- [ ] Create Render Web Service in Render dashboard
- [ ] Set root directory to `backend`
- [ ] Set build command to `mvn clean package -DskipTests`
- [ ] Set start command to `catalina.sh run`
- [ ] Set port to `8080`
- [ ] Wait for deployment completes

### Verification
- [ ] Test frontend loads at `https://your-app.vercel.app`
- [ ] Test SPA routing returns HTML, not 404
- [ ] Test backend health at `/crop-disease-backend/api/health`
- [ ] Test auth flow (login, session persistence across refresh)
- [ ] Verify database tables exist and are empty
- [ ] Test file upload (optional)

---

## 🎉 Next Steps

After successful deployment:

1. **Security:**
   - Disable DIRECTORY LISTING on TiDB
   - Enable TiDB Cloud backups
   - Configure TiDB firewall (VPC mode)
   - Set TiDB resource limits

2. **Monitoring:**
   - Set up Render health checks
   - Enable TiDB query monitoring
   - Set up alerts for CPU > 80% or storage > 5 GiB

3. **Development:**
   - Set up TiDB Cloud backup restore testing
   - Test rollback procedure
   - Document custom environment variables

4. **Optimization:**
   - Migrate MEDIA_DIR to object storage (optional)
   - Enable TiDB bufferpool optimizations
   - Monitor and adjust DB pool size

---

## 📞 Quick Reference

### Environment Variables (Render) ⚠️

⚠️ **CRITICAL FOR TIDB CLOUD:** Use `TIDB_USERNAME` with cluster prefix, not `TIDB_USER`.

**The correct username format is: `{CLUSTER_PREFIX}.{username}`**
Example: `yFJAKJMQqWXk1tX.krishimitra_user`

Your TiDB Cloud username prefix will be shown in your cluster details. Get it from:
TiDB Cloud Dashboard → Cluster → **Overview** or **Connection** tab → **User configuration**

```bash
# Database (REQUIRED - note TIDB_USERNAME, not TIDB_USER)
TIDB_HOST=crash-mitra-db.up.railway.app
TIDB_USERNAME=yFJAKJMQqWXk1tX.krishimitra_user   # <-- Add YOUR cluster prefix
TIDB_PASSWORD=YOUR_TIDB_PASSWORD_HERE

# Application
CORS_ALLOWED_ORIGINS=https://your-app.vercel.app
MEDIA_DIR=/var/lib/krishimitra/media
AI_API_KEY=
AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
AI_MODEL=seed-2-0-lite-260428
```

### URLs

```
Frontend: https://your-app.vercel.app
Backend:  https://your-app-backend.onrender.com/crop-disease-backend
Health:   https://your-app-backend.onrender.com/crop-disease-backend/api/health
Database: connection string set via TIDB_HOST/TIDB_USER/TIDB_PASSWORD
```

### Files

```
frontend/vercel.json                    # Vercel rewrite rule (Fix A)
backend/src/main/webapp/META-INF/context.xml  # SameSite=None (Fix B)
backend/src/main/resources/db.properties     # DB connection (Fixed)
backend/schema.sql                        # Database schema (Need to import)
```

Good luck with your deployment! 🚀

---

**Version:** 2.0 (Fixed)
**Changes:** Added vercel.json rewrite, fixed cookie config, corrected health URL, added db.properties, clarified schema import, documented Option A vs B
