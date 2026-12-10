---
name: setup-scripts-explanation
description: Explanation of setup-install and setup-verify scripts for KrishiMitra project
metadata:
  type: reference
---

# Setup Scripts Explained

These are **PowerShell scripts** created to help with installation and verification of the KrishiMitra project on Windows machines.

---

## ✅ setup-verify.ps1

### What does it do?
This script **checks if your computer meets all the requirements** before you start installing the project.

### Why is it useful?
- **Saves time** - catches common mistakes early (wrong Java version, missing tools, etc.)
- **Clear feedback** - tells you exactly what's wrong and where to download it
- **Guarantees success** - prevents installation failures due to missing prerequisites

### What does it check?
Checks 9 different tools:
1. Git - for cloning the repository
2. JDK 25 - required for the backend (MUST be version 25)
3. Maven 3.9+ - for building the backend
4. Node.js 20.19+ or 22.12+ - for building the frontend
5. NPM - automatically installed with Node.js
6. MySQL 8.0+ - for the database

### How to use?
```powershell
# Right-click → Run with PowerShell
# Or run in terminal:
powershell -ExecutionPolicy Bypass -File setup-verify.ps1
```

### Example Output:
```
======================================================
 KrishiMitra - Environment Verification
======================================================

Checking Git...        [PASS]
Checking JDK 25...      [PASS]
Checking Maven 3.9+...  [PASS]
Checking Node.js...     [PASS]
Checking MySQL Server... [FOUND]
```

or

```
Checking Git...     [PASS]
Checking JDK 25...   [FAIL]
  Required: 25
  Found: JDK 21
  Download: https://adoptium.net/temurin/releases/?version=25
```

### When would you NOT need it?
- ✅ If you already have all the required tools installed and working
- ✅ If you're using Docker deployment (can't use Docker without these tools anyway)
- ✅ If you're deploying to Railway (no tools needed - one-click deployment)

---

## ✅ setup-install-windows.ps1

### What does it do?
This script **automates the entire installation process** for Windows users.

### Why is it useful?
- **One-click setup** - no need to manually download and install tools one by one
- **Downloads required software** - automatically gets Git, JDK 25, Maven, Node.js
- **Creates build scripts** - generates helper scripts for building the backend and frontend
- **Provides confirmation prompts** - guides you through configuration step-by-step

### What does it create?

**1. Downloads Software Files (to download-temp folder):**
- Git installer .zip
- JDK 25 .zip
- Maven .zip
- Node.js .msi

**2. Creates Helper Scripts:**
- `install-backend.bat` - Maven build command for backend
- `install-frontend.bat` - NPM install + build command for frontend
- `install-env-setup.bat` - Interactive setup for credentials

**3. Creates Configuration File:**
- `config.properties` - User credentials template

### How to use?
```powershell
# Open PowerShell as regular user (not Administrator)
.\setup-install-windows.ps1
```

### What happens after running it?
The script outputs instructions with 3 quick steps:
1. Run `install-env-setup.bat` (configure credentials)
2. Run `install-backend.bat` (build backend WAR)
3. Run `install-frontend.bat` (build frontend)

---

## 🔍 Key Differences

| Aspect | setup-verify.ps1 | setup-install-windows.ps1 |
|--------|------------------|---------------------------|
| **Purpose** | Check if tools are installed | Download and install tools for you |
| **Time Required** | 30 seconds | 10-30 minutes (for downloads) |
| **Output** | Pass/fail report | Downloads & creates scripts |
| **Overwrites Files** | No | Downloads are in separate folder |
| **Reversible** | Yes (no changes) | No (tools installed to system) |
| **When to Use** | Before installing | During installation |
| **Essential?** | Optional (skip if you know what you're doing) | Optional (skip if you have everything installed) |

---

## 🎯 When Should YOU Use These? (Your Options)

### Option A: Using Railway (No Setup Scripts Needed) ✨

```bash
# Your friend doesn't need to run these!
# Just:
1. Download repo
2. Goes to railway.app
3. Clicks deploy
4. Done! ✅
```

**These scripts are NOT needed for Railway deployment.**

---

### Option B: Local Docker Deployment

```bash
# He isn't installing software individually
# He's just running:
docker-compose -f backend/docker-compose.yml up -d

# But the setup-verify script is useful check before starting:
powershell -ExecutionPolicy Bypass -File setup-verify.ps1
```

**Use setup-verify if you want to make sure the Docker images will build successfully.**

---

### Option C: Manual Installation (Downloads Everything for You)

```powershell
# This is for users who prefer automated setup
.\setup-install-windows.ps1

# Then:
.\install-env-setup.bat
.\install-backend.bat
.\install-frontend.bat
```

**Only for users uncomfortable downloading tools individually.**

---

### Option D: Already Have Everything Installed

```bash
# If friend already has Java 25, MySQL, Node.js installed
# Skip these scripts entirely!

# Just:
1. git clone
2. Create database
3. Set AI_API_KEY
4. Build and run
```

**These scripts are NOT needed if he already has the tools.**

---

## 📊 Decision Flowchart

```mermaid
graph TD
    A[Want to deploy KrishiMitra?] --> B{Choose Deployment Method}

    B -->|Railway| C[Skip setup scripts!]
    B -->|Docker| D{Knows the tools versions?}
    B -->|Manual| E{Comfortable installing individually?}

    D -->|Yes| F[Skip setup-verify, go straight to docker-compose]
    D -->|No| G[Run setup-verify first]

    E -->|Yes| H[Run setup-verify, skip automatic tool downloads]
    E -->|No| I[Run setup-install-windows.ps1]
```

---

## 🔧 Real-World Example

### Scenario: Your Friend Sitting on His Laptop

**He doesn't know anything about the project yet.**

#### Without Setup Scripts 🤯
```
Me: "Go to GitHub, clone this repo"
Him: "What's GitHub? I've never written code"
Me: "Download JDK 25... [gives link]"
Him: "Which button to click? Java 25?"

18 hours later they give up 😬
```

#### With setup-verify.ps1 ✅
```
Me: "Run this script on your laptop"
Him: "✓" (open path, click)

Script:
======================================================
 KrishiMitra - Environment Verification
======================================================
Checking Git...        [PASS]
Checking JDK 25...      [FAIL]
  Required: 25
  Found: JDK 21
  Download: [clickable link]

Him: [clicks link, installs JDK 25]
Me: "Run it again"
Him: "All Passes! ✓"

Me: "Great! Now you're ready!"
```

#### With setup-install-windows.ps1 🚀
```
Me: "Run this script"
Him: "✓" (open path, click)

Script:
[1 of 6]
Checking Git...     [PASS]
Checking JDK 25...   [PASS]
Checking Maven...    [PASS]
Checking Node.js...  [PASS]
Checking MySQL...    [PASS]

======================================================
 Setup Complete!
======================================================
Next steps:
1. Run: install-env-setup.bat
2. Run: install-backend.bat
3. Run: install-frontend.bat

Him: [clicks install-backend.bat]
Him: [builds backend] ✓
Him: [clicks install-frontend.bat]
Him: [builds frontend] ✓

Me: "Done! Ready to test!"
```

---

## 💡 Summary

### Files Created:
1. **setup-verify.ps1** - Checks if computer is ready
2. **setup-install-windows.ps1** - Automates tool downloads and creates helper scripts

### When to Skip:
- ✅ Using Railway (one-click deployment)
- ✅ Using Docker (all-in-one tool)
- ✅ Already installed required tools

### When to Use:
- ✅ Manual installation
- ✅ Need to verify tool compatibility
- ✅ Settling unclear configuration issues

### Best Use:
**Most users should skip these scripts!** Use Railway Pro or Docker for the easiest deployment.

These scripts are **optional helpers** for users who prefer the manual approach.

---

**Your friend probably doesn't need to run any of these scripts.** 🚀

He can just:
1. Push code to GitHub
2. Deploy to Railway
3. Add AI API key
4. Done!

Setup scripts are there **if** he wants t easier manual installation.
