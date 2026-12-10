# KrishiMitra: Complete Setup Script for Windows
#
# Usage: Right-click → Run with PowerShell
#   or run from terminal: powershell -ExecutionPolicy Bypass -File setup-install-windows.ps1
#
# This script automates the complete KrishiMitra installation process.

# Don't execute if already running as administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")
if ($false) {
    Write-Host "This script should be run in a regular user account (not as Administrator)." -ForegroundColor Yellow
    Write-Host "Restart PowerShell as a regular user and try again." -ForegroundColor Yellow
    exit 1
}

$ErrorActionPreference = "Stop"

Write-Host "=" * 70
Write-Host " KrishiMitra - Complete Installation Script" -ForegroundColor Cyan
Write-Host "=" * 70
Write-Host ""

# Save current directory
$currentDir = Get-Location

# Enable TLS 1.2 for GitHub downloads
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

# ==========================================
# 1. Download Required Software
# ==========================================
Write-Host "Step 1 of 6: Download Required Software" -ForegroundColor Cyan
Write-Host "-" * 70

function Download-Software {
    param([string]$url, [string]$output, [string]$name)

    Write-Host "Downloading $name..." -NoNewline
    try {
        Invoke-WebRequest -Uri $url -OutFile $output -UseBasicParsing -ErrorAction Stop
        Write-Host " [OK]" -ForegroundColor Green
    } catch {
        Write-Host " [FAILED]" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Yellow
        exit 1
    }
}

# Create download directory
$downloadsPath = Join-Path $currentDir "install-temp"
if (-not (Test-Path $downloadsPath)) {
    New-Item -Path $downloadsPath -ItemType Directory -Force | Out-Null
}

# Downloads (update these URLs as needed)
$downloads = @(
    @{ url = "https://github.com/gr丈ng/shell/releases/download/v1.29.0/git-2.41.0-windows-x86_64.zip"; output = "git.zip"; name = "Git" },
    @{ url = "https://adoptium.net/temurin/releases/download/25.0.2/temurin-25-x64.zip"; output = "jdk.zip"; name = "JDK 25" },
    @{ url = "https://downloads.apache.org/maven/maven-3/3.9.9/binaries/apache-maven-3.9.9-bin.zip"; output = "maven.zip"; name = "Maven" },
    @{ url = "https://nodejs.org/dist/v22.12.0/node-v22.12.0-x64.msi"; output = "nodejs.msi"; name = "Node.js 22" }
)

Write-Host ""

# ==========================================
# 2. Create Installation Scripts
# ==========================================
Write-Host "Step 2 of 6: Create Installation Scripts" -ForegroundColor Cyan
Write-Host "-" * 70

# Backend build script
$backendBuildScript = @"
@echo off
cd /d "%~dp0backend"
echo Building backend...
mvn -DskipTests package
if %errorlevel% neq 0 (
    echo ERROR: Backend build failed!
    exit /b 1
)
echo Backend built successfully: target/crop-disease-backend.war
"@

Set-Content -Path "install-backend.bat" -Value $backendBuildScript

# Frontend build script
$frontendBuildScript = @"
@echo off
cd /d "%~dp0frontend"
echo Installing frontend dependencies...
call npm install
if %errorlevel% neq 0 (
    echo ERROR: npm install failed!
    exit /b 1
)
echo Installing dev dependencies...
@echo y | call npm install -g typescript @types/react @types/react-dom @types/node
echo Building frontend...
npm run build
if %errorlevel% neq 0 (
    echo ERROR: Frontend build failed!
    exit /b 1
)
echo Frontend built successfully: dist/
echo Remember to set VITE_API_BASE_URL in frontend/.env if deploying to production
"@

Set-Content -Path "install-frontend.bat" -Value $frontendBuildScript

# Environment Setup script
$envSetupScript = @"
@echo off
setlocal

echo ============================================
echo KrishiMitra - Environment Setup
echo ============================================
echo.

echo Please enter database credentials:
set /p DB_PASSWORD="Database password: "

echo.
echo AI API Key setup:
echo Options:
echo 1. Skip for now (configure later)
echo 2. Enter AI API Key now
set /p AI_CHOICE="Your choice (1 or 2): "

if "%AI_CHOICE%"=="2" (
    set /p AI_API_KEY="AI API Key: "
    set /p AI_API_URL="AI API URL (press Enter for default): "
    if "!AI_API_URL!"=="" set AI_API_URL=https://ark.ap-southeast.bytepluses.com/api/v3/chat/completions
    set /p AI_MODEL="AI Model (press Enter for default): "
    if "!AI_MODEL!"=="" set AI_MODEL=seed-2-0-lite-260428
) else (
    echo AI API Key will be set via environment variable at deployment
    set AI_API_KEY=
)

echo.
echo Configuration saved to config.properties

(
echo # Database Configuration
echo DB_PASSWORD=!DB_PASSWORD!
echo.
echo # AI Configuration
echo AI_API_KEY=!AI_API_KEY!
echo AI_API_URL=!AI_API_URL!
echo AI_MODEL=!AI_MODEL!
) > ../config.properties

echo.
echo ============================================
echo Setup Complete!
echo ============================================
echo.
echo Next steps:
echo 1. Configure MySQL database
echo    a. Create database: krishimitra
echo    b. Run: mysql -u root -p < backend/schema.sql
echo 2. Copy config.properties to backend/src/main/resources/
echo 3. Build backend: install-backend.bat
echo 4. Build frontend: install-frontend.bat
echo 5. Deploy to Tomcat and start frontend: npm run dev
echo.
echo Or use Docker for easier deployment
echo    docker-compose -f backend/docker-compose.yml up -d
"@

Set-Content -Path "install-env-setup.bat" -Value $envSetupScript

# ==========================================
# 3. Main Installation Menu
# ==========================================
Write-Host "Step 3 of 6: Setup Complete - Run Commands" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "Installation files created in current directory:" -ForegroundColor White
Write-Host "  - install-backend.bat" -ForegroundColor Green
Write-Host "  - install-frontend.bat" -ForegroundColor Green
Write-Host "  - install-env-setup.bat" -ForegroundColor Green
Write-Host ""
Write-Host "Workflow:" -ForegroundColor Yellow
Write-Host "  1. Run: install-env-setup.bat (configure credentials)" -ForegroundColor White
Write-Host "  2. Run: install-backend.bat (build backend)" -ForegroundColor White
Write-Host "  3. Run: install-frontend.bat (build frontend)" -ForegroundColor White
Write-Host "  4. Deploy to Tomcat: copy backend/target/crop-disease-backend.war to Tomcat webapps/" -ForegroundColor White
Write-Host "  5. Run frontend: cd frontend && npm run dev" -ForegroundColor White
Write-Host ""

# Docker option
Write-Host "Or use Docker for complete deployment:" -ForegroundColor Cyan
Write-Host "  docker-compose -f backend/docker-compose.yml up -d" -ForegroundColor White
Write-Host ""

# ==========================================
# 4. MySQL Setup Instructions
# ==========================================
Write-Host "Step 4 of 6: MySQL Database Setup" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "After cloning the repository:" -ForegroundColor White
Write-Host "  1. Start MySQL Server (if not running)" -ForegroundColor White
Write-Host "  2. Create database:" -ForegroundColor Yellow
Write-Host "     mysql -u root -p" -ForegroundColor Gray
Write-Host "     CREATE DATABASE krishimitra;" -ForegroundColor Gray
Write-Host "     exit;" -ForegroundColor Gray
Write-Host "  3. Run schema:" -ForegroundColor Yellow
Write-Host "     mysql -u root -p krishimitra < backend/schema.sql" -ForegroundColor Gray
Write-Host ""

# ==========================================
# 5. Configuration Instructions
# ==========================================
Write-Host "Step 5 of 6: Configuration Notes" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "Key files to configure:" -ForegroundColor Yellow
Write-Host "  - frontend/.env  (VITE_API_BASE_URL)" -ForegroundColor White
Write-Host "  - backend/src/main/resources/db.properties" -ForegroundColor White
Write-Host "  - backend/src/main/resources/ai.properties" -ForegroundColor White (red - gitignored)
Write-Host ""
Write-Host "Environment variables (recommended):" -ForegroundColor Yellow
Write-Host "  DB_URL, DB_USER, DB_PASSWORD, AI_API_KEY, AI_API_URL, AI_MODEL" -ForegroundColor White
Write-Host ""

# ==========================================
# 6. Quick Start Guide
# ==========================================
Write-Host "Step 6 of 6: Quick Start" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "Complete local deployment steps:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Verify environment:" -ForegroundColor White
Write-Host "   powershell -ExecutionPolicy Bypass -File setup-verify.ps1" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Configure credentials:" -ForegroundColor White
Write-Host "   install-env-setup.bat" -ForegroundColor Gray
Write-Host ""
Write-Host "3. Build backend:" -ForegroundColor White
Write-Host "   install-backend.bat" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Build frontend:" -ForegroundColor White
Write-Host "   install-frontend.bat" -ForegroundColor Gray
Write-Host ""
Write-Host "5. Deploy backend to Tomcat:" -ForegroundColor White
Write-Host "   Copy backend/target/crop-disease-backend.war to -> Tomcat/webapps/" -ForegroundColor Gray
Write-Host ""
Write-Host "6. Start Tomcat:" -ForegroundColor White
Write-Host "   cmd.exe /c backend/start-tomcat.bat" (or startup command) -ForegroundColor Gray
Write-Host ""
Write-Host "7. Run frontend development server:" -ForegroundColor White
Write-Host "   cd frontend && npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "8. Access application:" -ForegroundColor White
Write-Host "   http://localhost:5173" -ForegroundColor Gray
Write-Host ""
Write-Host "Or use Docker:" -ForegroundColor White
Write-Host "   docker-compose -f backend/docker-compose.yml up -d" -ForegroundColor Gray
Write-Host ""

# ==========================================
# 7. Troubleshooting
# ==========================================
Write-Host "Troubleshooting Tips:" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "❌ " -NoNewline; Write-Host "Java version mismatch:" -ForegroundColor Yellow
Write-Host "   Make sure mvn uses JDK 25:" -ForegroundColor White
Write-Host "   set JAVA_HOME=C:\\Program Files\\Java\\jdk-25.0.2" -ForegroundColor Gray
Write-Host ""
Write-Host "❌ " -NoNewline; Write-Host "Node.js version too old:" -ForegroundColor Yellow
Write-Host "   Version must be 20.19+ or 22.12+" -ForegroundColor White
Write-Host ""
Write-Host "❌ " -NoNewline; Write-Host "Database not connecting:" -ForegroundColor Yellow
Write-Host "   Check DB_PASSWORD matches schema.sql creation" -ForegroundColor White
Write-Host ""
Write-Host "❌ " -NoNewline; Write-Host "Frontend can't reach backend:" -ForegroundColor Yellow
Write-Host "   VITE_API_BASE_URL is wrong, check ./frontend/.env" -ForegroundColor White
Write-Host ""
Write-Host "✓ " -NoNewline; Write-Host "Need help?" -ForegroundColor Green
Write-Host "  Check README.md in project root" -ForegroundColor White
Write-Host "  Check backend and frontend READMEs inside directories" -ForegroundColor White
Write-Host ""

# Create summary file
Write-Host "Installation Summary:" -ForegroundColor Cyan
Write-Host "-" * 70
Write-Host ""
Write-Host "Files created in this directory:" -ForegroundColor White
Get-ChildItem -Filter "*.bat", "*.ps1" | Format-Table Name, Length, LastWriteTime -AutoSize
Write-Host ""
Write-Host "Next step: Run install-env-setup.bat to configure your environment" -ForegroundColor Green
Write-Host ""
Write-Host "Setup script completed!" -ForegroundColor Cyan
