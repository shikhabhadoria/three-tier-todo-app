# Three-Tier Task Manager (React + Node.js + MongoDB)

Simple 3-tier app for learning Docker:
- **Frontend**: React (Vite) served by Nginx (`:3000`)
- **Backend**: Node.js + Express REST API (`:5000`)
- **Database**: MongoDB with persistent volume (`:27017`)

```text
Browser (:3000) -> frontend (Nginx) -> backend (Node.js :5000) -> mongodb (:27017) -> Volume (todo_mongo_data)
```

---

## Setup

```bash
git clone https://github.com/shikhabhadoria/three-tier-todo-app.git
cd three-tier-todo-app

# Create .env files from templates
cp .env.example .env
cp backend/.env.example backend/.env
```

---

## Part 1: Manual Docker Build & Run

### 1. Create Network & Volume
```bash
docker network create todo-net
docker volume create todo_mongo_data
```

### 2. Build All 3 Images
```bash
docker build -t three-tier-mongodb:1.0 ./database
docker build -t three-tier-backend:1.0 ./backend
docker build -t three-tier-frontend:1.0 ./frontend
```

### 3. Run MongoDB Container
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

### 4. Run Backend Container (using `.env`)
```bash
docker run -d \
  --name backend \
  --network todo-net \
  -p 5000:5000 \
  --env-file ./backend/.env \
  three-tier-backend:1.0
```

### 5. Run Frontend Container
```bash
docker run -d \
  --name frontend \
  --network todo-net \
  -p 3000:80 \
  three-tier-frontend:1.0
```

### 6. Verify App & Test Volume Persistence
Open **http://localhost:3000** and add a task.

Delete and recreate `mongodb` — your tasks stay because of `todo_mongo_data`:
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

### 7. Clean Up Manual Containers
```bash
docker rm -f frontend backend mongodb
docker network rm todo-net
docker volume rm todo_mongo_data
```

---

## Part 2: Automation with Docker Compose

### 1. Build & Start Everything
```bash
docker compose up -d --build
```

### 2. Check Status & Logs
```bash
docker compose ps
docker compose logs -f
```
Open **http://localhost:3000** (API health check: `http://localhost:3000/api/health`).

### 3. Stop / Reset
```bash
# Stop containers, keep MongoDB data
docker compose down

# Stop containers AND delete MongoDB volume
docker compose down -v
```

---

## Part 3: Public URL & CI/CD Pipeline

- **Public HTTP URL**: http://todo.129.225.81.100.sslip.io (also available over HTTPS: https://todo.129.225.81.100.sslip.io)
- **Reverse Proxy**: Caddy on the VM routes `todo.129.225.81.100.sslip.io` &rarr; `127.0.0.1:3000` (Frontend Docker container).

### GitHub Actions Pipeline (`.github/workflows/ci-cd.yml`)
Runs automatically on every push to `main` in 3 simple stages:
1. **Basic Checks & Tests**: Runs `npm run check` + `npm test` on `backend` and `npm run build` on `frontend`.
2. **Build Docker Images**: Builds `./database`, `./backend`, and `./frontend` Docker images to catch Dockerfile issues early.
3. **Deploy to VM**: SSHes into the VM, runs `git pull origin main` and `docker compose up -d --build`, and verifies `http://localhost:3000/api/health`.

**Required GitHub Repository Secrets:**
- `VM_HOST` — VM public IP (`129.225.81.100`)
- `VM_USER` — SSH username (`ubuntu`)
- `VM_SSH_KEY` — Private SSH key authorized on the VM

