Fast Setup (Docker) - Manual Commands

Since there is no docker-compose file, run each container step by step.

1. Install Docker

- Install Docker Desktop from docker.com
- Start Docker Desktop
- Wait until the whale icon turns green

2. Start MySQL database

// powershell
docker run -d --name krishimitra-db -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=krishimitra mysql:8

Wait 30 seconds for MySQL to start.

3. Import database tables

// powershell
docker exec -i krishimitra-db mysql -uroot -proot krishimitra < backend/schema.sql

4. Build and start backend

// powershell
cd backend
docker build -t krishimitra-backend .
docker run -d --name krishimitra-backend -p 8080:8080 -e DB_URL=jdbc:mysql://host.docker.internal:3306/krishimitra -e DB_USER=root -e DB_PASSWORD=root -e CORS_ALLOWED_ORIGINS=http://localhost:5173 -e AI_API_KEY=your-key-here krishimitra-backend

5. Build and start frontend

// powershell
cd ../frontend
docker build -t krishimitra-frontend .
docker run -d --name krishimitra-frontend -p 5173:80 krishimitra-frontend

6. Open the app

- Go to http://localhost:5173
- Test login, register, create report

Manual Setup (No Docker)

1. Install tools

- JDK 25 - https://adoptium.net (project requires Java 25:  maven.compiler.release=25 )
- MySQL 8 - https://dev.mysql.com/downloads/mysql/
- Maven - https://maven.apache.org/download.cgi
- Node.js 20+ - https://nodejs.org

2. Create database

// sql
CREATE DATABASE krishimitra DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

3. Import tables

// powershell
mysql -u root -p < backend/schema.sql

4. Set API key

- Copy  backend/src/main/resources/ai.properties.example  →  ai.properties 
- Add your AI API key there

5. Set CORS (required for login cookies)

PowerShell:

// powershell
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173"

6. Start backend

// powershell
cd backend
mvn -q compile
# Deploy WAR to Tomcat 11, or use IDE run config

7. Start frontend

// powershell
cd frontend
npm install
npm run dev

8. Open the app

- http://localhost:5173 (Vite dev server)
- API runs on port 8080

Important Notes

- AI API key: Without it, AI assistant shows "not configured" but app still works
- CORS: Without  CORS_ALLOWED_ORIGINS , login will fail on different ports
- Database: Must start before backend, or  /api/health  shows 503
- Java version: Must be 25 (Dockerfiles use JDK 25)
- SameSite cookies: Docker uses SameSite=None via context.xml for cross-site cookies