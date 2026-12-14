# 🌱 KrishiMitra - Quick Setup for Your Friend

This is the **EASIEST way** to run the complete website - no need to install Java, MySQL, Node.js, or Tomcat individually!

## Quick Start (5-Minute Setup)

### Step 1: Install Docker Desktop
1. Download and install [Docker Desktop for Windows](https://www.docker.com/products/docker-desktop)
2. Start Docker Desktop and let it finish initializing
3. **IMPORTANT:** Click the Docker icon in your system tray, go to **Settings → Resources → WSL 2 Integrations**, and enable it for **Ubuntu** (or your WSL distribution)

### Step 2: Clone the Repository (Your friend should do this)
```powershell
git clone https://github.com/jasdroid-cpp/Crop-disease-report-portal.git
cd Crop-disease-report-portal\backend
```

### Step 3: Create Environment File
1. Inside the `backend` folder, create a file named `.env`
2. Open it with Notepad or any text editor
3. Add these lines (replace `YourPassword123` with a unique password):

```
DB_PASSWORD=YourPassword123
DB_USER=krishimitra_user
AI_API_KEY=
```

**Note:** Keep the `.env` file safe - don't share it or commit it to GitHub!

### Step 4: Build and Run the Website
```powershell
docker compose up --build -d
```

### Step 5: Open the Website
Open your browser and go to:
```
http://localhost:5174
```

**That's it!** The website is now running with both frontend and backend.

---

## Common Issues & Solutions

### ⚠️ Port Already in Use
If you see "port is already allocated" error:

```powershell
# Stop all Docker containers
docker compose down

# Restart with different port (optional)
# Edit backend\docker-compose.yml, change line 97 from "5174:80" to "5175:80"
# Then run: docker compose up --build -d
```

### 🐛 "WSL 2 Integration Not Working"
If the Docker icon stays on the status bar without connecting:

1. Make sure Docker Desktop is fully started (wait 1-2 minutes)
2. Check **Settings → General → Automatically check for updates**
3. Restart Docker Desktop and try again

### 🔄 Restart the Website After Code Changes
If you edit any code and want to see changes:

```powershell
# From backend folder, rebuild and restart
docker compose up --build -d
```

### 🔴 Stop the Website
To stop but keep the database (so you don't lose data):

```powershell
docker compose down
```

To completely remove (this deletes the database):

```powershell
docker compose down -v
```

---

## How It Works (Magic Explained)

1. **MySQL Database** - Runs in a container on port 3307
2. **Backend API** - Java server runs on port 8080
3. **Frontend Web App** - React app served on port 5174

Only one port (5174) you need to remember - the website URL!

---

## Need Help?

If something doesn't work:
1. Check Docker Desktop is running
2. Look at these files in this project:
   - `backend/docker-compose.yml` - Docker configuration
   - `SETUP_FOR_FRIEND.txt` - Detailed manual setup instructions
