# Frontend Tier - Multi-Stage Build (React + Vite -> Nginx)

# Stage 1: Build the static React bundle
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency manifests first for better layer caching
COPY package*.json ./
RUN npm install

# Copy frontend source files and build production bundle
COPY index.html vite.config.js ./
COPY src ./src

# Optional build-time API URL override (empty defaults to Nginx /api proxy)
ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Stage 2: Serve static files with lightweight Nginx
FROM nginx:1.27-alpine AS production

# Remove default Nginx site config and copy our custom reverse-proxy config
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled React assets from the builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
