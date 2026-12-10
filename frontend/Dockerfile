# KrishiMitra frontend: build the static assets and serve with nginx
# This file builds the React TypeScript app and serves it via nginx
#
#   docker build -t krishimitra-frontend .
#   docker run -p 5173:80 krishimitra-frontend
#
# The dist build is served from the nginx root path.

# ---------- Stage 1: build ----------
FROM node:22.12-alpine AS build

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache libc6-compat

# Copy package files first for caching
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
# VITE_API_BASE_URL is set at build time
RUN npm run build

# ---------- Stage 2: runtime ----------
FROM nginx:alpine

# Copy the build from previous stage
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
