# KrishiMitra

Crop advisory web app for farmers: seasonal crop guidance, a disease knowledge base,
a problem-report flow with photo/video upload, weather, an AI assistant, and accounts.

- **Frontend** — React + TypeScript + Vite + Tailwind (`frontend/`)
- **Backend** — Jakarta Servlets on Apache Tomcat, MySQL (`backend/`)
- **AI assistant** — answers offline from a local knowledge base; uses an
  OpenAI-compatible model API when a key is configured

## Requirements

| Tool | Version used here |
| --- | --- |
| JDK | 25 or newer (backend compiles with `--release 25`) |
| Maven | 3.9+ |
| Node.js | 20+ (22 in CI) |
| MySQL | 8.0+ |
| Tomcat | 11 (Jakarta Servlet 6.1) |

## Local setup

### 1. Database

```bash
mysql -u root -p < backend/schema.sql
```

This creates the `krishimitra` database and its four tables (`users`,
`crop_reports`, `report_media`, `report_status_history`). It is safe to re-run.

### 2. Backend

```bash
cd backend
mvn package            # builds target/crop-disease-backend.war
```

Deploy `target/crop-disease-backend.war` to `$CATALINA_HOME/webapps/`, then set the
environment variables from the table below. On Windows the Tomcat service reads them
from the service environment (`tomcat11w.exe` → Java → Java Options, or
`setx /M`), so restart the service after changing them.

Health check: `GET http://localhost:8085/crop-disease-backend/api/health`
returns `200` with `{"status":"success","database":"connected"}`.

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env     # adjust VITE_API_BASE_URL if needed
npm run dev              # http://localhost:5173
```

The dev server runs on port 5173 and the backend on 8085; the backend allows
that origin by default.

## Configuration

Backend values are read from environment variables first, then from
`backend/src/main/resources/ai.properties` or `db.properties` (both git-ignored;
copy the matching `.example` file). Nothing secret belongs in the repository.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DB_URL` | no | JDBC URL, default `jdbc:mysql://localhost:3306/krishimitra?useSSL=false&serverTimezone=UTC` |
| `DB_USER` | no | MySQL user, default `root` |
| `DB_PASSWORD` | **yes** | MySQL password |
| `DB_POOL_SIZE` | no | Maximum pooled connections, default `10` |
| `CORS_ALLOWED_ORIGINS` | **in production** | Comma-separated exact origins, e.g. `https://krishimitra.example` |
| `AI_API_KEY` | no | Enables live AI answers (`ARK_API_KEY` / `OPENAI_API_KEY` also accepted) |
| `AI_API_URL` | no | OpenAI-compatible endpoint, defaults to BytePlus ModelArk |
| `AI_MODEL` | no | Model id enabled on that account |

Frontend, inlined at **build** time:

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend API base, e.g. `https://api.example.com/api` or `/api`. Defaults to the local Tomcat URL |

## Deployment

Build both halves, then serve them from one domain:

```bash
cd frontend && npm ci && VITE_API_BASE_URL=/api npm run build
cd ../backend && mvn -DskipTests package
```

`frontend/dist/` is static output; `backend/target/crop-disease-backend.war` goes to
Tomcat. Serve both behind one domain so the session cookie stays first-party:

```nginx
server {
    listen 443 ssl;
    server_name krishimitra.example;

    root /var/www/krishimitra;          # copy of frontend/dist
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;   # client-side routing
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8085/crop-disease-backend/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 30m;       # reports accept media up to 25 MB
    }
}
```

### Notes

- **Sessions** persist across restarts and redeploys
  (`backend/src/main/webapp/META-INF/context.xml`, Tomcat `FileStore` under
  `${catalina.base}/sessions`). This is per-server: running more than one Tomcat
  instance would need the shared JDBC store instead.
- **Media limits** are 25 MB per report for images (JPG/PNG/WEBP) and videos
  (MP4/WebM/MOV). The type is decided from the file bytes, not the declared MIME type.
- **AI endpoint** requires a logged-in session and is limited to 15 questions per
  user per minute. Without a key it answers 503 and the frontend falls back to the
  offline knowledge base.
- **Login** allows 10 attempts per client address per 5 minutes.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an account (`fullName`, `email`, `mobileNumber`, `password`, `role`) |
| `POST` | `/api/auth/login` | Start a session |
| `POST` | `/api/auth/guest` | Temporary guest session |
| `POST` | `/api/auth/logout` | End the session |
| `GET` | `/api/auth/me` | Current session user |
| `DELETE` | `/api/auth/account` | Permanently delete the account and its reports |
| `GET` / `POST` | `/api/reports` | List / create the current user's reports |
| `GET` / `DELETE` | `/api/reports/{id}` | Read / delete one report |
| `POST` | `/api/reports/{id}/photo` | Attach or replace media (multipart field `photo`) |
| `GET` | `/api/reports/{id}/photo` | Fetch the uploaded photo or video |
| `PATCH` | `/api/reports/{id}/status` | Mark a report resolved |
| `POST` | `/api/ai-assistant` | AI chat completion (session required) |
| `GET` | `/api/health` | Backend + database health |

## Development checks

```bash
cd frontend && npm run typecheck && npm run build
cd backend  && mvn -DskipTests package
```

CI runs the same two jobs on every push to `main` and on pull requests
(`.github/workflows/ci.yml`). There is no automated test suite yet.
