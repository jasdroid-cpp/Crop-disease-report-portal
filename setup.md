# 🌱 KrishiMitra - Quick Setup Guide

This project is a full-stack crop disease detection portal with:
- **Frontend**: React + TypeScript + Vite (modern web UI)
- **Backend**: Java (Spring/Tomcat) API server
- **Database**: MySQL 8.0
- **AI Integration**: Optional AI feature for disease predictions

---

## 🚀 OPTION 1: Docker Desktop (Recommended - Easiest)

**REQUIRES:** Only Docker Desktop

### What Docker Does:
Docker runs everything automatically in isolated containers (no installation of Java, MySQL, Tomcat, or Node.js needed individually).

### Setup Steps:

#### Step 1: Install Docker Desktop
- Download from [docker.com/products/docker-desktop](https://www.docker.com/products/docker-desktop)
- Install it
- **Windows specific:** Enable WSL 2 Integration (see "Troubleshooting" below)

#### Step 2: Clone & Configure
```powershell
git clone https://github.com/jasdroid-cpp/Crop-disease-report-portal.git
cd Crop-disease-report-portal\backend

# Create .env file with:
# (create a new file named .env and add these lines)
DB_PASSWORD=ChooseYourLocalPassword123
DB_USER=krishimitra_user
AI_API_KEY=
```

#### Step 3: Run Everything
```powershell
docker compose up --build -d
```

#### Step 4: Open the App
Open browser to: **http://localhost:5174**

Done! ✓

---

## 📦 OPTION 2: Manual Setup (Do It Yourself)

**REQUIRES:**
1. ✅ Git
2. ✅ JDK 25 (Java Development Kit)
3. ✅ Maven 3.9+
4. ✅ Node.js 22+
5. ✅ MySQL 8+
6. ✅ Apache Tomcat 11

### Step 1: Install Required Software

#### a) Install 7-Zip (for extracting WAR files)
- Download: [7-zip.org](https://www.7-zip.org/download.html)

#### b) Install Git
- Download: [git-scm.com](https://git-scm.com/download/win)
- Run Git Bash

#### c) Install JDK 25
- Download Oracle JDK 25 or Eclipse Temurin 25
- Extract to: `C:\Program Files\Java\jdk-25`
- **Set JAVA_HOME environment variable:**
  - Click Start → Search "Edit the system environment variables"
  - Click "Environment Variables"
  - Under "System variables", click "New":
    - Variable name: `JAVA_HOME`
    - Variable value: `C:\Program Files\Java\jdk-25`
  - Click OK to save

#### d) Install Maven
- Download Apache Maven 3.9: [maven.apache.org/download.cgi](https://maven.apache.org/download.cgi)
- Extract to: `C:\Program Files\Maven`
- **Add to System PATH:**
  - Open Environment Variables (same as above)
  - Under "System variables", find `Path`, click "Edit"
  - Add new entry: `C:\Program Files\Maven\bin`

#### e) Install Node.js 22+
- Download from: [nodejs.org](https://nodejs.org/)
- Choose LTS version
- Install with default options
- **Verify installation** by running in PowerShell:
  ```powershell
  java -version
  mvn -version
  node -v
  npm -v
  ```

#### f) Install MySQL 8+
- Download: [dev.mysql.com/downloads/installer](https://dev.mysql.com/downloads/installer/)
- Run installer, choose "Developer Default"
- Set root password (remember it!)
- Select "Developer Default" features (MySQL Server + Workbench)

#### g) Install Apache Tomcat 11
- Download: [tomcat.apache.org/whichversion.html](https://tomcat.apache.org/whichversion.html)
- Extract to: `C:\Program Files\Apache Tomcat 11`
- Port check: Ensure ports 8080, 8085 are free in `bin\service.bat install` or `conf\server.xml`

---

### Step 2: Clone the Repository

```powershell
git clone https://github.com/jasdroid-cpp/Crop-disease-report-portal.git
cd Crop-disease-report-portal
```

---

### Step 3: Database Setup

#### Method A: Create Database Manually (MySQL Workbench)
1. Open MySQL Workbench
2. Connect to local MySQL server
3. Run SQL:
   ```sql
   CREATE DATABASE krishimitra;
   ```

#### Method B: Automated Setup (MySQL Command Line)
```powershell
cmd.exe /c "mysql -u root -p < backend\schema.sql"
```
- Enter MySQL root password when prompted
- This creates `krishimitra` database automatically

---

### Step 4: Backend Configuration

```powershell
cd backend
cp src\main\resources\db.properties.example src\main\resources\db.properties
```

Edit `backend\src\main\resources\db.properties`:
```
db.url=jdbc:mysql://localhost:3306/krishimitra?useSSL=false&serverTimezone=UTC
db.username=krishimitra_user
db.password=YourMySQLPassword
```

---

### Step 5: Build Backend

```powershell
cd backend
mvn -B package
```

**Output:** A WAR file will be created at `backend\target\crop-disease-backend.war`

---

### Step 6: Deploy Backend to Tomcat

1. Copy the WAR file:
   - File location: `C:\path\to\project\backend\target\crop-disease-backend.war`
   - Destination: `C:\Program Files\Apache Tomcat 11\webapps\`

2. Configure Tomcat port (if needed):
   - Edit: `C:\Program Files\Apache Tomcat 11\conf\server.xml`
   - Find `<Connector port="8085"` line
   - Change to: `<Connector port="8085" ...>`
   - Or choose a free port

3. Start Tomcat:
   ```powershell
   cd "C:\Program Files\Apache Tomcat 11\bin"
   startup.bat
   ```
   Wait until console shows "Server startup in X ms"

**Backend runs at:** `http://localhost:8080/crop-disease-backend/api/health`

---

### Step 7: Frontend Setup

Open **a NEW** PowerShell window and run:

```powershell
cd Crop-disease-report-portal\frontend
npm ci
npm run dev
```

**Frontend runs at:** `http://localhost:5173`

---

### Step 8: Deploy Frontend to Tomcat (Optional)

If you want to serve frontend via Tomcat instead of Vite:

1. Build frontend:
   ```powershell
   cd frontend
   npm run build
   ```

2. Copy `frontend\dist` folder to:
   `C:\Program Files\Apache Tomcat 11\webapps\ROOT\`
   OR rename as custom app, e.g., `ROOT` or `crop-disease-frontend`

3. Restart Tomcat:
   ```powershell
   cd "C:\Program Files\Apache Tomcat 11\bin"
   shutdown.bat
   startup.bat
   ```

**This makes the app accessible at:** `http://localhost:8080/`

---

## 🔄 Restart After Code Changes

### Manual Method:
```powershell
# Backend:
cd backend
mvn clean package
# Copy WAR to Tomcat webapps and restart Tomcat

# Frontend:
cd frontend
npm run dev
```

### Docker Method:
```powershell
docker compose up --build -d
```

---

## 🔴 Stop the Application

### Manual Method:
```powershell
# Stop Tomcat:
cd "C:\Program Files\Apache Tomcat 11\bin"
shutdown.bat

# Stop Backend:
# Kill the npm process in the frontend window

# Start again:
# Run the start commands in reverse order
```

### Docker Method:
```powershell
docker compose down
```

---

## 🐛 Common Troubleshooting

### "Port Already in Use" Error
```powershell
# Docker mode: Change port in backend\docker-compose.yml, line 97
# Example: "5174:80" → "5175:80"

# Manual mode: Change Tomcat port in server.xml (line ~70)
# Example: <Connector port="8085" ...>
```

### Database Connection Fails
- MySQL root password may be wrong
- Check MySQL is running: `systemctl status mysql` (WSL) or services.msc (Windows)
- Verify `db.properties` settings match your MySQL setup

### Backend Won't Build
- Ensure `JAVA_HOME` is set correctly in System Variables
- Check Maven version: `mvn -version` (must be 3.9+)
- Check JDK version: `java -version` (must be 25)

### Frontend Won't Start
- Node.js version check: `node -v` (must be 22+)
- Check npm: `npm -v`
- Clean install: `rm -r node_modules && npm ci`

### Docker WSL 2 Issue (Windows Only)
1. Click Docker icon → Settings → Resources → WSL 2 Integrations
2. Enable for your WSL distribution (Ubuntu, etc.)
3. Restart Docker Desktop

### AI Features Not Working
- Set `AI_API_KEY` in `.env` file (backend folder or docker-compose env vars)
- Without AI key, the app still works - it uses offline knowledge base

---

## 📝 Summary

| Option | Software Required | Time to Setup | Complexity |
|--------|-------------------|--------------|-----------|
| **Docker** | Docker Desktop | 20 minutes | ⭐ Easy |
| **Manual** | Git, JDK 25, Maven, Node.js 22+, MySQL 8+, Tomcat 11 | 2-3 hours | ⭐⭐⭐ Medium |
| **Manual (Tomcat only)** | Same + Tomcat | 2-3 hours | ⭐⭐⭐ Medium |

**I recommend Docker for friends - it's much simpler and less error-prone!**

---

## 🔗 Useful URLs

- Docker Desktop: https://www.docker.com/products/docker-desktop
- GitHub Repo: https://github.com/jasdroid-cpp/Crop-disease-report-portal

---

## 📚 Additional Files

- `backend/schema.sql` - Database schema
- `backend/docker-compose.yml` - Docker configuration
- `backend/src/main/resources/db.properties.example` - Database config template
- `backend/Dockerfile` - Backend container build instructions
- `frontend/Dockerfile` - Frontend container build instructions
