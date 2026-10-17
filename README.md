# Aditya Raj - Portfolio Frontend

A modern, high-performance portfolio built with **Next.js (App Router)**, **TypeScript**, and **Tailwind CSS**. 
Features subtle animations using GSAP and Framer Motion.

---

## ⚡ Quick Start with `start_local.sh`

The recommended and easiest way to run, build, and manage this project is via the included `start_local.sh` script:

```bash
# 1. Start the portfolio container in background on port 3001
./start_local.sh start

# 2. Check health and container status
./start_local.sh status

# 3. Stream real-time container logs
./start_local.sh logs

# 4. Stop the container
./start_local.sh stop
```

The site will be immediately live and responding at: **[http://localhost:3001](http://localhost:3001)**.

### Available Commands in `start_local.sh`:
| Command | Description |
|---|---|
| `./start_local.sh start` | Build & launch the container on port `3001` (with healthcheck wait) |
| `./start_local.sh start --fresh` | Cold rebuild without Docker cache and launch |
| `./start_local.sh stop` | Gracefully shut down and remove container |
| `./start_local.sh restart` | Stop and restart container |
| `./start_local.sh logs` | Follow live container stdout/stderr logs |
| `./start_local.sh status` | Check container health and HTTP 200 response |
| `./start_local.sh doctor` | Run preflight diagnostics (Docker daemon, port availability, files) |
| `./start_local.sh local` | Run locally via `npm run dev` directly without Docker |

---

## 🐳 Docker Architecture & Optimizations

This project includes a production-grade container configuration modeled after clean modern engineering practices:

- **Multi-Stage Build (`Dockerfile`):**
  - `deps`: Caches `package.json` & `package-lock.json` and runs `npm ci`.
  - `builder`: Compiles Next.js with standalone server tracing enabled.
  - `runner`: Uses `node:24-alpine` with an unprivileged non-root system user (`nextjs:nodejs`), excluding dev dependencies and source files for minimal attack surface and lightweight image size.
- **Built-in Health Checks:** Automatically validates `curl -f http://localhost:3000/` every 15s to ensure zero downtime and verified container health.
- **Log Rotation:** Restricts Docker json-file logging to max 10MB across 3 files to prevent disk exhaustion.
- **Environment Driven:** Uses `.env` / `.env.example` to allow port overrides (`PORT=3001` by default so it doesn't conflict with other services running on `3000`).

---

## 💻 Manual Setup & Local Development (without Docker)

If you prefer developing locally:

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open [http://localhost:3000](http://localhost:3000) or [http://localhost:3001](http://localhost:3001).

---

## 🏗 Architecture & Content Layer

This frontend is designed to be fully functional statically, but is prepared for future integration with a headless CMS or custom backend. 
- **Content:** Initial content is located in `src/content/defaults.ts`.
- **Data Fetching:** The UI requests data through an abstraction layer `src/lib/content/provider.ts`. 
- **Resilience:** If the API backend fails or `CONTENT_API_URL` is omitted, the provider safely falls back to local data bundles without breaking the UI.

For more details on the architecture and migration, see the `/docs` folder:
- [Architecture](docs/ARCHITECTURE.md)
- [Project Audit](docs/PROJECT_AUDIT.md)
- [Implementation Checklist](docs/IMPLEMENTATION_CHECKLIST.md)
