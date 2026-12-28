# KrishiMitra – Crop Disease Report Portal

KrishiMitra is a web-based agricultural information and crop disease reporting portal designed to help farmers submit crop-related problems and find useful farming information in one place.

Farmers can create an account, report crop problems with details and supporting photographs, and view their submitted reports. The portal also brings together information about weather, soil types, climate zones, seasonal crops, fertilizers, and crop diseases. An AI assistant provides preliminary guidance about crop-related questions.

> **Important:** AI responses and information in the disease library are for preliminary guidance only. They are not a guaranteed diagnosis and are not a replacement for advice from a qualified agricultural expert.

## Table of Contents

- [Main Features](#main-features)
- [Project Modules](#project-modules)
- [Technology Stack](#technology-stack)
- [How the Application Works](#how-the-application-works)
- [Project Requirements](#project-requirements)
- [Run with Docker](#run-with-docker-manual-container-commands)
- [Run Without Docker](#run-without-docker-manual-setup)
- [Configuration and Troubleshooting](#configuration-and-troubleshooting)
- [Testing](#testing)
- [Team Members](#team-members)
- [Future Scope](#future-scope)
- [Notes for Contributors](#notes-for-contributors)

## Main Features

- Farmer registration and login.
- Crop problem reporting with crop details, location, symptoms, and photo upload.
- Viewing and tracking submitted reports.
- Weather information and forecasts.
- Information about soil types and climate zones of India.
- Seasonal crop calendar and information about crops, fruits, and vegetables.
- Fertilizer guide and educational videos.
- Crop disease library with disease information cards.
- Ask KrishiMitra AI assistant for preliminary farming guidance.

## Project Modules

| Module | Main Responsibility |
|---|---|
| Authentication and Roles | Registration, login, session handling, and role-based access for the supported account roles. |
| Report Submission | Accepts crop details, symptoms, location, and supporting photographs. |
| Weather and Soil | Displays weather information, soil types, and climate zones. |
| Crops and Diseases | Provides seasonal crop information and a crop disease library. |
| Fertilizer and AI | Provides fertilizer information, educational videos, and AI-based preliminary guidance. |

## Technology Stack

### Frontend

| Technology | Purpose in the Project |
|---|---|
| HTML5 | Structures the web pages. |
| CSS3 | Styles page layouts and visual elements. |
| JavaScript | Supports browser-side interactions. |
| TypeScript | Adds static type checking to JavaScript code. |
| React 18 | Builds the user interface using reusable components. |
| Vite 7 | Provides the frontend development server and build tooling. |
| Tailwind CSS 3 | Provides utility classes for styling. |
| React Router 7 | Handles navigation between frontend pages. |
| Framer Motion | Adds interface animations and transitions. |
| Lucide React | Provides icons for the interface. |
| ESLint | Identifies code-quality issues and potential JavaScript/TypeScript problems. |
| vite-plugin-pwa | Adds Progressive Web App functionality so the site can be installable where supported. |

### Backend

| Technology | Purpose in the Project |
|---|---|
| Java JDK 25 | Provides the Java development and runtime tools used by the backend. |
| JDBC | Connects Java code to the MySQL database. |
| Jakarta Servlets 6.1 | Receives and processes HTTP requests. |
| Apache Tomcat 11 | Runs the Java Servlet application. |
| Apache Maven | Manages Java dependencies and build tasks. |
| REST APIs | Provide endpoints through which the frontend communicates with the backend. |
| JSON | Data format used for API requests and responses. |
| Gson | Converts Java objects to JSON and JSON to Java objects. |
| HikariCP | Manages a pool of reusable database connections. |
| JUnit 5 | Supports automated Java tests. |

### Database

| Technology | Purpose in the Project |
|---|---|
| MySQL 8.0 | Relational database used to store application data. |
| SQL | Language used to create, read, update, and delete database records. |
| MySQL Workbench | Graphical tool for working with the MySQL database. |
| JDBC transactions | Group related database operations so they can be committed or rolled back together. |
| LONGBLOB | MySQL binary data type used for large binary content such as crop photographs, where the database schema stores images this way. |
| LONGTEXT | MySQL text data type used for long descriptions or text content. It serves a CLOB-like purpose. |

### Authentication and Security

- **HttpSession:** Keeps track of a user's session between requests.
- **Cookies:** Store browser-side values used by the application, including session-related information.
- **BCrypt:** Hashes passwords before they are stored. Passwords should never be stored as plain text.
- **PreparedStatement:** Uses parameterised SQL statements to reduce the risk of SQL injection.
- **CSRF helper check:** A helper class checks for Cross-Site Request Forgery protection. In this project, it is a helper class, not a Servlet filter.
- **Role column:** Stores the supported account role values, such as `farmer` and `user`.

### AI Integration

The AI assistant uses an OpenAI-compatible API through the BytePlus Ark endpoint. A Java Servlet sends the request to the configured API and returns the response to the application.

Keep API credentials outside source control. Never paste a real API key into this README or commit it to GitHub.

### Development Tools

- **Visual Studio Code:** Code editor used for project development.
- **Git:** Tracks source-code changes.
- **GitHub:** Hosts and shares the Git repository.
- **Node.js:** Runtime required by frontend development tools.
- **npm:** Installs and manages frontend packages.
- **Postman:** Helps test backend API endpoints.
- **Google Chrome:** Browser used to run and test the website.
- **Docker:** Runs application components in containers.
- **Docker Compose:** Not currently used because a `docker-compose.yml` file is not included in the repository. The Docker instructions below start each container manually.

## How the Application Works

1. A farmer opens the website in a browser.
2. The React frontend displays pages and collects the farmer's input.
3. The frontend sends a request to a Java Servlet REST API.
4. The backend validates and processes the request.
5. JDBC communicates with MySQL to read or save the required information.
6. The backend returns a JSON response to the frontend.
7. React updates the page and displays the result to the farmer.
8. When the AI assistant is used, the Java backend also sends the relevant request to the configured AI API.

### Architecture at a Glance

```text
Farmer / Browser
       |
       v
React 18 + TypeScript Frontend
       |
       | REST API request / JSON response
       v
Java Servlets on Apache Tomcat
       |
       v
Service / DAO / JDBC
       |
       v
MySQL 8.0 Database

Java Servlet  <---->  BytePlus Ark AI API
                    (when the AI assistant is used)
```

## Project Requirements

The current setup instructions specify the following tools and versions:

- JDK 25
- MySQL 8.0
- Apache Maven
- Node.js 20 or later
- Apache Tomcat 11 for deploying the Servlet application
- Docker Desktop when using the container-based setup

Make sure the installed versions match the project configuration before running the application.

## Run with Docker (Manual Container Commands)

The repository setup notes indicate that a `docker-compose.yml` file is not included. Start each container individually by following these steps.

### 1. Start Docker Desktop

Install Docker Desktop and start it. Wait until Docker reports that the Docker Engine is running.

### 2. Start the MySQL container

Run this command in PowerShell from the project root directory:

```powershell
docker run -d --name krishimitra-db -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=krishimitra mysql:8
```

Wait for MySQL to finish starting before importing the schema. You can check the container logs with:

```powershell
docker logs krishimitra-db
```

### 3. Import the database schema

Run this command in PowerShell from the project root directory:

```powershell
Get-Content .\backend\schema.sql -Raw | docker exec -i krishimitra-db mysql -uroot -proot krishimitra
```

### 4. Build and start the backend container

Run these commands from the project root directory:

```powershell
cd .\backend
docker build -t krishimitra-backend .
docker run -d --name krishimitra-backend -p 8080:8080 -e DB_URL=jdbc:mysql://host.docker.internal:3306/krishimitra -e DB_USER=root -e DB_PASSWORD=root -e CORS_ALLOWED_ORIGINS=http://localhost:5173 -e AI_API_KEY=your-key-here krishimitra-backend
```

Replace `your-key-here` with your own valid AI API key if you want to use the AI assistant. Do not publish the key or commit it to GitHub.

The database connection shown above uses `host.docker.internal`, which allows the backend container to reach the MySQL port published on the Windows host by Docker Desktop.

### 5. Build and start the frontend container

Open a new PowerShell terminal, or return to the project root directory, and run:

```powershell
cd .\frontend
docker build -t krishimitra-frontend .
docker run -d --name krishimitra-frontend -p 5173:80 krishimitra-frontend
```

### 6. Open the website

Open this address in Chrome:

```text
http://localhost:5173
```

The example Docker commands publish the frontend on port `5173`, the backend on port `8080`, and MySQL on port `3306`.

## Run Without Docker (Manual Setup)

### 1. Install the required tools

Install the following software:

- [JDK 25](https://adoptium.net/)
- [MySQL 8.0](https://dev.mysql.com/downloads/mysql/)
- [Apache Maven](https://maven.apache.org/download.cgi)
- [Node.js 20 or later](https://nodejs.org/)
- [Apache Tomcat 11](https://tomcat.apache.org/)

### 2. Create the database

Open MySQL Workbench or a MySQL client and run:

```sql
CREATE DATABASE krishimitra
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_0900_ai_ci;
```

### 3. Import the database tables

From PowerShell in the project root directory, run:

```powershell
Get-Content .\backend\schema.sql -Raw | mysql -u root -p krishimitra
```

Enter the MySQL root password when prompted.

Alternatively, open `backend/schema.sql` in MySQL Workbench, select the `krishimitra` database, and execute the script.

### 4. Configure the AI API key

Copy:

```text
backend/src/main/resources/ai.properties.example
```

to a new file named:

```text
backend/src/main/resources/ai.properties
```

Add your own AI API key using the property format shown in `ai.properties.example`. Do not commit the real key or the new `ai.properties` file to GitHub.

### 5. Configure the frontend origin for CORS

In the PowerShell terminal used to start the backend, set:

```powershell
$env:CORS_ALLOWED_ORIGINS="http://localhost:5173"
```

Make sure this environment variable is available to the Tomcat process. If Tomcat is started from an IDE, add the variable to that IDE's run configuration as well.

### 6. Build and start the backend

Run the following commands from the backend directory:

```powershell
cd .\backend
mvn clean package
```

Deploy the generated WAR file from `backend/target/` to Apache Tomcat 11, or use the project's configured IDE/Tomcat run configuration. Check the Maven output and Tomcat logs if deployment fails.

The examples in this README use backend port `8080`. The actual port and application context path depend on the local Tomcat configuration. Make sure the frontend API base URL points to the correct backend address and API path.

### 7. Start the frontend

Open another PowerShell terminal and run:

```powershell
cd .\frontend
npm install
npm run dev
```

### 8. Open the application

- **Frontend:** `http://localhost:5173`
- **Backend:** The Tomcat host and port configured for the backend (the examples in this README use port `8080`).

## Configuration and Troubleshooting

| Problem | What to Check |
|---|---|
| AI assistant says it is not configured | Check that a valid AI API key has been configured using the method supported by the current setup. The rest of the application may still work without the AI key. |
| Login does not work across frontend and backend ports | Check that `CORS_ALLOWED_ORIGINS` is set to `http://localhost:5173` and that the backend's credential and cookie settings are configured correctly. |
| Database connection fails or `/api/health` returns an error | Make sure MySQL is running, the `krishimitra` database and tables have been created, and the backend database URL and credentials are correct. |
| Frontend cannot reach the backend | Confirm that the backend is running and that the frontend API base URL points to the correct backend host, port, and context path. |
| Port is already in use | Stop the other application using the required port or configure a free port consistently in the application and its frontend configuration. |
| Docker container already exists | Check existing containers with `docker ps -a`. Remove an old project container only when you are sure it is no longer needed. |
| MySQL is not ready when the schema import runs | Check `docker logs krishimitra-db` and retry the import after MySQL has completed startup. |

> **Security note:** The sample Docker command uses `root` as the MySQL password for local development convenience. Change the sample credentials and use appropriately restricted database credentials for any shared, hosted, or production environment. Do not expose database ports or secrets publicly unless the deployment has been configured securely.

> **Cookie note:** The Docker setup may use `SameSite=None` through its Tomcat `context.xml` configuration for cross-site cookies. Cookie settings must match the frontend/backend origin arrangement and the security requirements of the deployment environment.

## Testing

The project includes JUnit 5 for Java tests. Important application checks include:

- Register with valid details.
- Attempt login with valid and invalid credentials.
- Submit a crop report with the required details and a photograph.
- Confirm that a user who is not logged in cannot submit a protected report.
- Open a submitted report and check its displayed details and status.
- Search the crop disease library and confirm that relevant results are shown.

Record the actual result of each test when testing the application. Do not label a test as passed until it has been run and verified.

## Team Members

**Project Guide:** Prof. Sunita Rai

| Role | Name |
|---|---|
| Team Leader | Asmita Patane (Roll No. 307) |
| Team Member | Jaspreet Kaur Cheema (Roll No. 208) |
| Team Member | Sanskruti Ilake (Roll No. 225) |
| Team Member | Hinal Damare (Roll No. 209) |
| Team Member | Tushar Talpade (Roll No. 318) |

## Future Scope

- Improve AI-assisted crop disease guidance and photo-based detection.
- Add SMS or WhatsApp notifications.
- Expand regional-language support.
- Add a map view of disease-affected areas.

## Notes for Contributors

- Keep passwords and API keys out of source code and GitHub commits.
- Do not commit local configuration files containing secrets.
- Update this README whenever setup commands, dependencies, modules, or supported features change.
- Keep descriptions aligned with features that are actually implemented and tested.
- Before submitting changes, test the affected frontend and backend functionality.

---

**KrishiMitra – Crop Disease Report Portal**
