# 🧪 Manual  Setup 

> **Simple, step-by-step guide for the KrishiMitra app manually**

---


- ✅ JDK 25, Maven, Node.js 20.19+, MySQL 8.0+
- ✅ Manual installation (every step explained below)

---

## 📋 **Prerequisites List**

| Tool | Version Needed | Download Link |
|------|----------------|---------------|
| **Git** | Any recent version | [Download Git](https://git-scm.com/download/win) |
| **JDK 25** | Specifically NOT 21, must be version 25 | [Download JDK 25](https://adoptium.net/temurin/releases/?version=25) |
| **Maven** | 3.9+ | [Download Maven](https://maven.apache.org/download.cgi) |
| **Node.js** | 20.19+ or 22.12+ | [Download Node.js](https://nodejs.org/) |
| **MySQL** | 8.0+ | [Download MySQL](https://dev.mysql.com/downloads/mysql/) |
| **Tomcat** | 11 | [Download Tomcat 11](https://tomcat.apache.org/download-11.cgi) |

**After downloading these tools, your friend must restart his terminal/command prompt before using them.**

---

## 🚀 **Step 1: Download and Install Tools**

### Option A: Let's verify first (Recommended)

Tell your friend to open a new terminal (PowerShell for Windows) and run:

```powershell
powershell -ExecutionPolicy Bypass -File setup-verify.ps1
```

This will tell him what's installed and what's missing + download links.

### Option B: Install all tools manually

1. **Git**
   - Download from https://git-scm.com/download/win
   - Click "Next" → "Next" → "Install"
   - **Important:** Restart terminal after installation

2. **JDK 25**
   - Download from https://adoptium.net/temurin/releases/?version=25
   - Choose "Windows x64"
   - Install it
   - **Important:** Restart terminal after installation

3. **Node.js**
   - Download from https://nodejs.org/
   - Click LTS (recommended)
   - Install it
   - **Important:** Restart terminal after installation

4. **Maven**
   - Download from https://maven.apache.org/download.cgi
   - Unzip to a folder (e.g., C:\Programs\maven)
   - **Important:** Restart terminal after installation

5. **MySQL 8.0**
   - Download from https://dev.mysql.com/downloads/mysql/
   - **Important 1:** During installation, set root password (remember this!)
   - **Important 2:** Choose "Development Computer" as configuration
   - **Important 3:** Click "Execute" to complete all steps
   - **Important 4:** Restart terminal after installation

6. **Tomcat 11** (Optional - only for testing backend with Tomcat)
   - Download from https://tomcat.apache.org/download-11.cgi
   - Extract to C:\Program Files\Apache\Tomcat11
   - **Important:** Restart terminal after installation

---

## 📥 **Step 2: Clone the Repository**

```bash
# Open new terminal (PowerShell for Windows)
git clone https://github.com/jasdroid-cpp/Crop-disease-report-portal.git
cd Crop-disease-report-portal
```

If git command doesn't work:
- Check Git is installed: `git --version`
- If version doesn't show, restart terminal or re-install Git

---

## 🗄️ **Step 3: Set Up MySQL Database**

### 3.1 Start MySQL

**If MySQL installed as Windows service:**
- Go to Windows Settings → Services → Find "MySQL80"
- Make sure it says "Started"

**If MySQL not running:**
- Go to: Start Menu → MySQL → MySQL Community Server → Start MySQL Server

### 3.2 Create Database

Open a new terminal or MySQL command prompt and run:

```bash
# Log in to MySQL (use his root password, not my example)
mysql -u root -p
```

**Enter password when prompted** (the one he set during MySQL installation)

Then run these SQL commands inside MySQL:

```sql
-- Create the database
CREATE DATABASE krishimitra CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

-- Create a database user (optional, different from root)
CREATE USER 'krishimitra_user'@'localhost' IDENTIFIED BY 'your_password_here';
GRANT ALL PRIVILEGES ON krishimitra.* TO 'krishimitra_user'@'localhost';
FLUSH PRIVILEGES;

-- Exit MySQL
exit;

# Set a variable (he can use any password)
set DB_PASSWORD=your_password_here

# Run the schema
mysql -u root -p krishimitra < backend/schema.sql
```

If this fails, check:
- ❌ MySQL not running → Start MySQL from Services
- ❌ Wrong password → Check root password
- ❌ Version old → Must install MySQL 8.0+ (5.7 won't work)

---

## 🔑 **Step 4: Get AI API Key (Optional but Recommended)**

**This is REQUIRED if he wants the AI chat to work with live responses.**

### Option A: Get an API Key from BytePlus ModelArk (Easiest)

1. Go to https://ark.bytepluses.com (created for this project)
2. Sign up or log in
3. Get an API key
4. Save it somewhere easy to find

**API Key format:** `ark-xxxxxxxxxxxxxxxx...`
(Example in README: `ark-275e89ee-2fde-4f6f-83e0-980cfbc52a0f-5e2c0b`)

### Option B: Skip for now

If he skips this, the app will still work but:
- ❌ AI chat won't use live API
- ✅ App will use **offline knowledge base** instead
- ✅ All other features (weather, crops, reports, etc.) work fine

---

## 📂 **Step 5: Set Environment Variables**

### For Backend (Backend AI & Database settings)

**Option A: Environment Variables (Recommended for testing)**

```bash
# Set variables in current terminal (only works in this terminal session)
set DB_PASSWORD=your_password_here
set AI_API_KEY=his_api_key_here  # If he has one
set AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
set AI_MODEL=seed-2-0-lite-260428
```

**Option B: Create .properties file (Alternative)**

```bash
# Create backend/src/main/resources/db.properties
# Add this to the file:
db.password=your_password_here

# Create backend/src/main/resources/ai.properties (if he has API key)
# Add this to the file:
AI_API_KEY=his_api_key_here
AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
AI_MODEL=seed-2-0-lite-260428
```

---

## 🏗️ **Step 6: Build Backend**

```bash
# Open terminal in project root
cd backend

# Build the backend WAR file
mvn clean package -DskipTests
```

**Expected output:**
```
[INFO] BUILD SUCCESS
[INFO] Total time: XX s
[INFO] Built at: [datetime]
```

**Files created:**
- `backend/target/crop-disease-backend.war` (This is what gets deployed)

**If build fails:**

❌ **"invalid target release: 25"**
   - Version is wrong → Install **JDK 25** (not 21)
   - Set JAVA_HOME to JDK 25 folder
   - Restart terminal

❌ **Maven error**
   - Maven using wrong Java
   - Set `JAVA_HOME` to JDK 25
   - Restart terminal

❌ **"Dependencies not resolved"**
   - Maven jar missing
   - Re-download Maven
   - Restart terminal

---

## 🕐 **Step 7: Start Backend (with Tomcat)**

**If he wants to test with Tomcat:**

1. **Start Tomcat**
   ```bash
   # Windows
   C:\Program Files\Apache\Tomcat11\bin\startup.bat

   # Linux/Mac
   ./Catalina start
   ```

2. **Deploy WAR to Tomcat**
   - Find `backend\target\crop-disease-backend.war`
   - Copy it to: `C:\Program Files\Apache\Tomcat11\webapps\`
   - Tomcat will auto-deploy (extract to `webapps/crop-disease-backend`)

3. **Verify backend is running**
   - Open browser and visit: http://localhost:8085/crop-disease-backend/api/health
   - Should see: `{"status":"success","database":"connected"}`

**OR (Simpler: Use Docker to test backend)**

```bash
# Run only backend and database (skip Tomcat)
docker-compose -f backend/docker-compose.yml up backend mysql -d
```

Then Backend health check: http://localhost:8080/crop-disease-backend/api/health

---

## ⚡ **Step 8: Build Frontend**

```bash
# Open new terminal (to not conflict with backend)
# Go to project root
cd frontend

# Install dependencies
npm install

# Create environment file
copy .env.example .env

# OR for Docker environment:
echo VITE_API_BASE_URL=http://localhost:8080/crop-disease-backend/api > .env

# Build the frontend
npm run build
```

**Files created:**
- `frontend/dist/` (Contains HTML, CSS, JavaScript)

**If build fails:**

❌ **"Node version too old"**
   - Install Node.js 20.19+ or 22.12+
   - Restart terminal

❌ **"npm install fails"**
   - Check internet connection
   - Try: `npm config set registry https://registry.npmmirror.com`
   - Run `npm install` again

---

## 🚀 **Step 9: Start Frontend Development Server**

```bash
# Still in frontend directory
npm run dev
```

**Look for this in output:**
```
VITE v7.x.x ready in xxx ms

➜  Local:   http://localhost:5173/
➜  Network: use --host to expose
```

**Important:** Keep this terminal open! Don't close it.

---

## ✅ **Step 10: Test the Application**

Open browser and go to: **http://localhost:5173**

### Test Checklist:

- [ ] Home page loads
- [ ] Header shows "KrishiMitra"
- [ ] Navigation menu works (Weather, Season Crop, etc.)
- [ ] Footer shows correctly

### Test User Features:

- [ ] Click "Register"
- [ ] Create new account
  - Full Name (Test Farmer)
  - Email (test@farmer.com)
  - Mobile Number (9876543210)
  - Password (password123)
- [ ] Click "Login" with new account
- [ ] Go to Dashboard
- [ ] Logout successfully

### Test Other Pages:

- [ ] Weather page loads
- [ ] Season Crop page loads
- [ ] Fertilizer Guide page works
- [ ] Crop Disease page loads

### Test Problem Reporting (with photo):

- [ ] Go to "Report a Problem"
- [ ] Select crop (Wheat)
- [ ] Select disease (Rust)
- [ ] Upload photo (can use any image file)
- [ ] Submit report
- [ ] Check Dashboard for report in list

### Test AI Assistant:

- [ ] Click chat icon (bottom right)
- [ ] Ask question: "What should I do for wheat rust?"
- [ ] **With AI Key:** Should see AI response
- [ ] **Without AI Key:** Should see offline knowledge base response

### Test Logout:

- [ ] Click "Logout" (Footer)
- [ ] Returns to home page
- [ ] Can't access dashboard without login

---

## 🔧 **Common Problems & Solutions**

| Problem | Solution |
|---------|----------|
| **"invalid target release: 25"** | JDK installed wrong → Reinstall JDK 25 |
| **"Node version too old"** | Install Node.js 20.19+ or 22.12+ |
| **MySQL not found** | Start MySQL from Windows Services |
| **Database connection refused** | Check DB_PASSWORD variable is set |
| **Backend returns 404** | Tomcat not started or WAR not deployed |
| **Frontend shows 404** | Frontend dev server not running |
| **Frontend can't reach backend** | VITE_API_BASE_URL wrong, or backend not running |
| **AI chat says "unavailable"** | No AI_API_KEY set (use offline mode) |
| **Maven builds but FAILS** | Check Java version with: `java -version && mvn -version` |
| **Build takes too long** | First build slow (downloads dependencies) |

---

## 📱 **Test Instructions for Your Friend**

**If he can't access localhost from mobile:**

1. Whatever IP your laptop has (check: `ipconfig` → IPv4 Address)
   - Example: 192.168.1.100

2. Type on mobile browser: `http://192.168.1.100:5173`

**But it's only on YOUR WiFi network** - only works if on same WiFi.

**Better approach: Test with localhost, then deploy to Railway for public testing**

---

## 🐋 **Alternative: Docker Testing (Easier)**

If all the above steps are too complex, docker-compose is much easier:

```bash
# 1. Install Docker Desktop from https://www.docker.com/products/docker-desktop

# 2. Run docker-compose in project root
docker-compose -f backend/docker-compose.yml up -d

# 3. Open browser to http://localhost

# 4. Stop: docker-compose -f backend/docker-compose.yml down
```

This runs everything (MySQL, Backend, Frontend) automatically!

---

## 🎯 **What "Testing" Means**

**With this manual setup, he can test:**

✅ All core features manually
✅ User registration and login
✅ Uploading photos (up to 25 MB)
✅ Database persistence
✅ AI chat (with or without API key)
✅ All pages and navigation

❌ Not meant for:
- Multiple users testing simultaneously
- Public sharing
- Commercial use

**For public testing/deployment: Use Railway Pro ($5/month)**

---

## 📞 **If He Gets Stuck**

1. Check error message carefully
2. See **INSTALLATION.md** for detailed troubleshooting
3. Check Docker alternative if java/* setup too hard

---

## ✨ **Summary - What He Needs**

For Manual Testing, he needs to complete (in order):

1. **Install 5 tools** (JDK 25, Maven, Node.js 20.19+, MySQL 8.0+, Git)
2. **Clone the repo** (`git clone` + `cd`)
3. **Set up database** (MySQL → CREATE DATABASE → schema.sql)
4. **Set AI key** (.env or direct terminal - optional)
5. **Build backend** (`mvn package`)
6. **Deploy to Tomcat** (or use Docker)
7. **Build frontend** (`npm install` + `npm run build`)
8. **Start frontend dev server** (`npm run dev`)
9. **Test in browser** (`http://localhost:5173`)

**Total steps:** ~8 separate actions

If docker - all 1-2 commands!

---

## 🎉 **Done!**

Once he completes these steps, he can test the entire application manually.

**Remember:**
- All features work WITHOUT AI key (uses offline knowledge base)
- Database persists after page refresh
- Photos/images stored in database (MySQL)
- All account data saved

**For real user testing, he should eventually deploy to Railway ($5/mo)**

This manual setup is JUST for early testing phase! 🚀
