# Three-Tier Task Manager (React + Node.js + MongoDB)

A simple three-tier web application built specifically for teaching Docker in two phases:
1. **Part 1 — Manual Docker Workflow**: Building each image individually, creating a custom bridge network & named volume, injecting `.env` at runtime, and starting each container by hand.
2. **Part 2 — Automated Workflow with Docker Compose**: Replacing all the manual commands with a single declarative `docker-compose.yml`.

---

## Architecture

```text
Browser (http://localhost:3000)
        │
        ▼
┌──────────────────────────────┐
│  Tier 3: Frontend Container  │  React (Vite) static files + Nginx reverse proxy (/api -> backend:5000)
│  Name: frontend  (Port 80)   │
└──────────────┬───────────────┘
               │  Docker Bridge Network (todo-net)
               ▼
┌──────────────────────────────┐
│  Tier 2: Backend Container   │  Node.js + Express + Mongoose REST API (reads backend/.env)
│  Name: backend   (Port 5000) │
└──────────────┬───────────────┘
               │  Docker Bridge Network (todo-net)
               ▼
┌──────────────────────────────┐
│  Tier 1: Database Container  │  MongoDB 7 + init-mongo.js seed script
│  Name: mongodb   (Port 27017)│
└──────────────┬───────────────┘
               │
               ▼
   Named Volume: todo_mongo_data (/data/db)
```

## Project Structure

```text
three-tier-todo-app/
├── database/
│   ├── Dockerfile           # Custom MongoDB image with seed script
│   └── init-mongo.js        # Seeds initial tasks on first boot
├── backend/
│   ├── src/
│   │   ├── models/Task.js   # Mongoose schema
│   │   └── server.js        # Express REST API + /api/health
│   ├── .env                 # Runtime env vars (loaded via --env-file / compose)
│   ├── .env.example         # Template for environment variables
│   ├── .dockerignore        # Prevents node_modules & .env from being baked into image
│   ├── Dockerfile           # Node.js Alpine image
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # React UI
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── vite.config.js
│   ├── nginx.conf           # Serves React SPA + proxies /api/ to backend:5000
│   ├── .dockerignore
│   ├── Dockerfile           # Multi-stage build: Node (build) -> Nginx (serve)
│   └── package.json
├── .env                     # Compose-level config (ports, DB credentials)
├── .env.example
├── docker-compose.yml       # Full-stack orchestration with volume, network, healthchecks
└── README.md
```

---

## Part 1: Manual Docker Build & Deployment (Step-by-Step Teaching)

Run all commands from the project root (`three-tier-todo-app/`).

### Step 0: Create Environment Files (If Cloned from GitHub)
`.env` files are gitignored so secrets are not committed to Git. Create them from the provided templates:

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

### Step 1: Create a Custom Docker Network
Containers on a user-defined bridge network can discover each other by **container name** (`mongodb`, `backend`, `frontend`) via Docker's built-in DNS.

```bash
docker network create todo-net
```

### Step 2: Create a Named Volume for MongoDB
Without a volume, deleting the MongoDB container wipes all stored tasks.

```bash
docker volume create todo_mongo_data
```

### Step 3: Build All Three Docker Images Manually

```bash
# 1. Build Database image
docker build -t three-tier-mongodb:1.0 ./database

# 2. Build Backend image
docker build -t three-tier-backend:1.0 ./backend

# 3. Build Frontend image (multi-stage: React build -> Nginx)
docker build -t three-tier-frontend:1.0 ./frontend

# Verify images and compare sizes
docker images | grep three-tier
```

### Step 4: Run Tier 1 — Database (MongoDB)

```bash
docker run -d \
  --name mongodb \
  --network todo-net \
  -p 27017:27017 \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=secret123 \
  -e MONGO_INITDB_DATABASE=todoapp \
  -v todo_mongo_data:/data/db \
  three-tier-mongodb:1.0
```

Check MongoDB logs:
```bash
docker logs mongodb
```

### Step 5: Run Tier 2 — Backend (Node.js API with `.env`)
Notice we pass `--env-file ./backend/.env` at runtime instead of copying `.env` into the Docker image.

```bash
docker run -d \
  --name backend \
  --network todo-net \
  -p 5000:5000 \
  --env-file ./backend/.env \
  three-tier-backend:1.0
```

Check backend logs and health endpoint:
```bash
docker logs backend
curl http://localhost:5000/api/health
```

### Step 6: Run Tier 3 — Frontend (React + Nginx)

```bash
docker run -d \
  --name frontend \
  --network todo-net \
  -p 3000:80 \
  three-tier-frontend:1.0
```

### Step 7: Test the Application & Demonstrate Volume Persistence
1. Open **http://localhost:3000** in your browser.
2. Add a couple of tasks via the UI (or `curl`):
   ```bash
   curl -X POST http://localhost:3000/api/tasks \
     -H "Content-Type: application/json" \
     -d '{"title": "Persisted in Docker volume!"}'
   ```
3. **Prove volume persistence**: Stop & delete the `mongodb` container, then recreate it with the same `-v todo_mongo_data:/data/db` flag:
   ```bash
   docker rm -f mongodb
   docker run -d \
     --name mongodb \
     --network todo-net \
     -p 27017:27017 \
     -e MONGO_INITDB_ROOT_USERNAME=admin \
     -e MONGO_INITDB_ROOT_PASSWORD=secret123 \
     -e MONGO_INITDB_DATABASE=todoapp \
     -v todo_mongo_data:/data/db \
     three-tier-mongodb:1.0
   ```
   Refresh the app — your tasks are still there!

### Step 8: Clean Up Before Switching to Docker Compose
Stop and remove the manually created containers, network, and (optionally) volume so Docker Compose can manage them cleanly:

```bash
docker rm -f frontend backend mongodb
docker network rm todo-net
# Optional: remove volume to start with a fresh database for the Compose demo
docker volume rm todo_mongo_data
```

---

## Part 2: Automating Everything with Docker Compose

Notice how all 6 manual steps (network, volume, 3 builds, 3 `docker run` commands, startup order, and healthchecks) collapse into **one command**:

### Start the Entire Stack

```bash
docker compose up -d --build
```

### Inspect Running Services, Logs, and Resources

```bash
# Check container status and healthchecks
docker compose ps

# Follow logs from all services (or a specific service)
docker compose logs -f
docker compose logs -f backend

# Verify created volume and network
docker volume ls | grep todo
docker network ls | grep todo
```

Open **http://localhost:3000** (or test via CLI):
```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/tasks
```

### Stop the Stack (Keep vs. Wipe Database Volume)

```bash
# Stop and remove containers + network, KEEP MongoDB volume data
docker compose down

# Start again — tasks are still preserved!
docker compose up -d

# Stop and remove containers + network AND DELETE the MongoDB volume
docker compose down -v
```

---

## Key Concepts Highlighted for Students

1. **Multi-Stage Frontend Dockerfile**: Builds the React app with Node.js (~400MB+), then copies only the static `dist/` folder into a tiny `nginx:1.27-alpine` image (~45MB).
2. **Never Bake Secrets into Images**: `backend/.dockerignore` excludes `.env`. Configuration is injected at runtime via `--env-file` (manual) or `env_file` / `environment` (Compose).
3. **Container DNS & Reverse Proxy**: Inside `todo-net`, `frontend` (Nginx) forwards `/api/*` to `http://backend:5000`, and `backend` connects to `mongodb:27017` — no hardcoded IP addresses!
4. **Named Volumes**: Data written to `/data/db` inside MongoDB is persisted in `todo_mongo_data` on the host, surviving container deletion and recreation.
5. **Healthchecks & `depends_on`**: In Compose, `backend` waits until `mongodb` passes its `mongosh` healthcheck, and `frontend` waits until `backend` passes `/api/health`.

