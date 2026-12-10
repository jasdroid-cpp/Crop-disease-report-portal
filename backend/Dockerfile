# KrishiMitra backend: build the WAR, then run it on Tomcat 11.
#
#   docker build -t krishimitra-backend .
#   docker run -p 8080:8080 -e DB_PASSWORD=... krishimitra-backend
#
# The WAR is deployed as crop-disease-backend.war because that filename becomes
# the URL prefix the frontend expects: /crop-disease-backend/api/...

# ---------- Stage 1: build ----------
# JDK 25 is required: pom.xml sets <maven.compiler.release>25</maven.compiler.release>.
FROM maven:3-eclipse-temurin-25 AS build

WORKDIR /src

# Copy the POM first so dependency downloads stay cached until it changes.
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
RUN mvn -B -DskipTests package

# ---------- Stage 2: runtime ----------
# Tomcat 11 is required: the servlets target Jakarta Servlet 6.1.
FROM tomcat:11-jdk25-temurin

# Drop the bundled sample apps so only this application is served.
RUN rm -rf /usr/local/tomcat/webapps/*

COPY --from=build /src/target/crop-disease-backend.war \
     /usr/local/tomcat/webapps/crop-disease-backend.war

# Cross-site session cookies: SameSite=None plus proxy-aware Secure.
# See docker/context.xml for why both settings are required.
COPY docker/context.xml /usr/local/tomcat/conf/context.xml

# Database and AI settings are supplied at runtime, never baked into the image:
#   DB_URL, DB_USER, DB_PASSWORD, DB_POOL_SIZE, CORS_ALLOWED_ORIGINS,
#   AI_API_KEY, AI_API_URL, AI_MODEL
# Without a reachable database the app still starts; /api/health reports 503.

EXPOSE 8080

CMD ["catalina.sh", "run"]
