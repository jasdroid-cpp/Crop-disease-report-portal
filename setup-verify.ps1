# KrishiMitra: Environment Verification Script for Windows
#
# Usage: Right-click → Run with PowerShell
#   or run from terminal: powershell -ExecutionPolicy Bypass -File setup-verify.ps1
#
# This script checks all required software versions before installation.

Write-Host "=" * 60
Write-Host " KrishiMitra - Environment Verification" -ForegroundColor Cyan
Write-Host "=" * 60
Write-Host ""

# Track errors
$errors = 0

# Function to check and report package
function Check-Command($command, $name, $versionRequirement) {
    Write-Host "Checking $name..." -NoNewline
    try {
        $version = & $command --version 2>&1 | Select-String -Pattern "\d+(\.\d+)*" | Select-Object -First 1
        if ($version -match $versionRequirement) {
            Write-Host "`t[PASS]" -ForegroundColor Green
            return $true
        } else {
            Write-Host "`t[FAIL]" -ForegroundColor Red
            Write-Host "  Required version: $versionRequirement" -ForegroundColor Yellow
            Write-Host "  Found version: $version" -ForegroundColor Yellow
            $errors++
            return $false
        }
    } catch {
        Write-Host "`t[FAIL]" -ForegroundColor Red
        Write-Host "  Error: $_" -ForegroundColor Yellow
        $errors++
        return $false
    }
}

# Required tools and their commands
$tools = @(
    @{ command = "git"; name = "Git"; minVersion = "2.0";  description = "Git version control" },
    @{ command = "java"; name = "JDK 25"; minVersion = "25"; description = "Java Development Kit (required)" },
    @{ command = "mvn";  name = "Maven 3.9+"; minVersion = "3.9", alias = "mvn --version" },
    @{ command = "node"; name = "Node.js 20.19+"; minVersion = "20.19", alias = "node -v" },
    @{ command = "node"; name = "NPM 10+"; minVersion = "10", alias = "npm -v" }
)

foreach ($tool in $tools) {
    $actualCommand = if ($tool.alias) { $tool.alias } else { $tool.command }
    $versionCommand = if ($tool.alias) { [string]("node -v; npm -v") } else { "${tool.command} --version" }
    Check-Command $actualCommand $tool.name $tool.minVersion
}

Write-Host ""
Write-Host "Checking MySQL Server..." -NoNewline
try {
    $mysqlVersion = & mysql --version 2>&1
    if ($mysqlVersion -match "8.0") {
        Write-Host " [PASS]" -ForegroundColor Green
        Write-Host "  $mysqlVersion" -ForegroundColor Gray
    } elseif ($mysqlVersion) {
        Write-Host " [FAIL]" -ForegroundColor Red
        Write-Host "  Required: MySQL 8.0+" -ForegroundColor Yellow
        Write-Host "  Found: $mysqlVersion" -ForegroundColor Yellow
        $errors++
    } else {
        Write-Host " [NOT INSTALLED]" -ForegroundColor Red
        Write-Host "  MySQL is not installed or not in PATH" -ForegroundColor Yellow
        $errors++
    }
} catch {
    Write-Host " [NOT INSTALLED]" -ForegroundColor Red
    Write-Host "  MySQL is not installed or not in PATH" -ForegroundColor Yellow
    $errors++
}

# Check Docker (optional but recommended)
Write-Host ""
Write-Host "Checking Docker (optional but recommended)..." -NoNewline
try {
    $dockerInfo = & docker --version 2>&1
    if ($dockerInfo -match "Docker version") {
        Write-Host " [FOUND]" -ForegroundColor Green
        Write-Host "  $dockerInfo" -ForegroundColor Gray
    } else {
        Write-Host " [NOT INSTALLED]" -ForegroundColor Yellow
        Write-Host "  Docker for easier deployment" -ForegroundColor Gray
    }
} catch {
    Write-Host " [NOT INSTALLED]" -ForegroundColor Yellow
    Write-Host "  Docker for easier deployment" -ForegroundColor Gray
}

# Summary
Write-Host ""
Write-Host "=" * 60
if ($errors -eq 0) {
    Write-Host "✓ All requirements are met!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Next steps:" -ForegroundColor Cyan
    Write-Host "  1. Clone or download the repository" -ForegroundColor White
    Write-Host "  2. Configure database credentials" -ForegroundColor White
    Write-Host "  3. Configure AI API key" -ForegroundColor White
    Write-Host "  4. Build backend and frontend" -ForegroundColor White
    Write-Host "  5. Start the application" -ForegroundColor White
    exit 0
} else {
    Write-Host "✗ $errors check(s) failed!" -ForegroundColor Red
    Write-Host ""
    Write-Host "Please install the missing software before proceeding:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Download links:" -ForegroundColor Cyan
    Write-Host "  - JDK 25: https://adoptium.net/temurin/releases/?version=25" -ForegroundColor White
    Write-Host "  - Maven 3.9+: https://maven.apache.org/download.cgi" -ForegroundColor White
    Write-Host "  - Node.js 20.19+/22.12+: https://nodejs.org/" -ForegroundColor White
    Write-Host "  - MySQL 8.0: https://dev.mysql.com/downloads/mysql/" -ForegroundColor White
    Write-Host "  - Git: https://git-scm.com/download/win" -ForegroundColor White
    Write-Host "  - Apache Tomcat 11: https://tomcat.apache.org/download-11.cgi" -ForegroundColor White
    Write-Host "  - Docker Desktop: https://www.docker.com/products/docker-desktop" -ForegroundColor White
    Write-Host ""
    Write-Host "IMPORTANT: After installing, restart your terminal/command prompt!" -ForegroundColor Yellow
    exit 1
}
