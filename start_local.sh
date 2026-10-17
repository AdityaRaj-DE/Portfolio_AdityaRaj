#!/usr/bin/env bash
# =============================================================================
# start_local.sh — Portfolio Aditya Raj local & container startup management.
#
# Commands:
#   ./start_local.sh                 Start portfolio via Docker Compose (Port: 3001)
#   ./start_local.sh start --fresh   Clean build without cache and start
#   ./start_local.sh stop            Stop running containers
#   ./start_local.sh restart         Restart containers
#   ./start_local.sh logs            View and follow container logs
#   ./start_local.sh status          Check health and container status
#   ./start_local.sh doctor          Preflight check (Docker, ports, files)
#   ./start_local.sh local           Run locally with node/npm without Docker
#   ./start_local.sh help            Show this help menu
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# ── Colors & Logging ──────────────────────────────────────────────────────────
NC='\033[0m'
BOLD='\033[1m'
DIM='\033[2m'
CYAN='\033[0;36m'
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[0;33m'

fail() {
    echo -e "${RED}❌ $1${NC}"
    [[ -n "${2:-}" ]] && echo -e "   ${DIM}$2${NC}"
    exit 1
}

warn() {
    echo -e "${YELLOW}⚠️  $1${NC}"
    [[ -n "${2:-}" ]] && echo -e "   ${DIM}$2${NC}"
}

info() {
    echo -e "${CYAN}ℹ️  $1${NC}"
}

ok() {
    echo -e "${GREEN}✅ $1${NC}"
}

step() {
    echo -e "⏳ ${BOLD}$1${NC}"
}

hr() {
    echo -e "${DIM}----------------------------------------------------------------------${NC}"
}

banner() {
    echo -e "${CYAN}"
    cat << "EOF"
    _       _ _ _                ____             _
   / \   __| (_) |_ _   _  __ _|  _ \ __ _       | |
  / _ \ / _` | | __| | | |/ _` | |_) / _` |   _  | |
 / ___ \ (_| | | |_| |_| | (_| |  _ < (_| |  | |_| |
/_/   \_\__,_|_|\__|\__, |\__,_|_| \_\__,_|   \___/ 
                    |___/                           
EOF
    echo -e "Portfolio Frontend Startup & Lifecycle Manager${NC}"
    echo ""
}

# ── Load Environment ─────────────────────────────────────────────────────────
setup_env() {
    if [[ ! -f .env ]]; then
        if [[ -f .env.example ]]; then
            info "No .env found. Copying .env.example to .env..."
            cp .env.example .env
            ok ".env created"
        fi
    fi
    if [[ -f .env ]]; then
        # Export env without overriding already exported vars
        set -a
        # shellcheck disable=SC1091
        source .env
        set +a
    fi
    PORT="${PORT:-3001}"
}

# ── Compose Wrapper ──────────────────────────────────────────────────────────
compose() {
    if docker compose version >/dev/null 2>&1; then
        docker compose "$@"
    elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose "$@"
    else
        fail "Neither 'docker compose' nor 'docker-compose' is installed or running."
    fi
}

# ── Preflight Checks ─────────────────────────────────────────────────────────
check_prereqs() {
    step "Checking Docker availability..."
    if ! command -v docker >/dev/null 2>&1; then
        fail "Docker binary not found in PATH. Please install Docker."
    fi

    if ! docker info >/dev/null 2>&1; then
        fail "Docker daemon is not running or current user lacks docker group permissions." \
             "Try: sudo systemctl start docker or check your user permissions."
    fi
    ok "Docker is available and running"
}

check_port() {
    local target_port="${1:-$PORT}"
    step "Checking if port $target_port is available..."

    # Check if our own container is already running on this port
    local existing_container
    existing_container=$(docker ps --filter "name=portfolio-frontend" --format "{{.ID}}" 2>/dev/null || true)

    # Use ss or lsof or nc to check port bind
    if command -v ss >/dev/null 2>&1; then
        if ss -tlnp | grep -q ":${target_port} "; then
            if [[ -n "$existing_container" ]]; then
                info "Port $target_port is currently bound by portfolio-frontend."
            else
                warn "Port $target_port is in use by another process or container." \
                     "You can change PORT in .env (e.g., PORT=3002)."
            fi
        else
            ok "Port $target_port is free"
        fi
    elif command -v lsof >/dev/null 2>&1; then
        if lsof -i ":${target_port}" >/dev/null 2>&1; then
            if [[ -n "$existing_container" ]]; then
                info "Port $target_port is bound by portfolio-frontend."
            else
                warn "Port $target_port is in use. You can change PORT in .env."
            fi
        else
            ok "Port $target_port is free"
        fi
    fi
}

# ── Commands ─────────────────────────────────────────────────────────────────
cmd_start() {
    setup_env
    banner
    check_prereqs
    check_port "$PORT"

    local fresh=false
    for arg in "$@"; do
        if [[ "$arg" == "--fresh" ]]; then
            fresh=true
        fi
    done

    hr
    if [[ "$fresh" == "true" ]]; then
        info "Running clean build (no-cache)..."
        compose build --no-cache
    else
        step "Building / updating container..."
        compose build
    fi

    step "Starting container..."
    compose up -d --wait --wait-timeout 60

    hr
    ok "Portfolio is up and running!"
    echo -e "   🌐 URL:         ${BOLD}${GREEN}http://localhost:${PORT}${NC}"
    echo -e "   📦 Container:   ${BOLD}portfolio-frontend${NC}"
    echo -e "   📋 View logs:   ${DIM}./start_local.sh logs${NC}"
    echo -e "   🛑 Stop:        ${DIM}./start_local.sh stop${NC}"
    hr
}

cmd_stop() {
    banner
    step "Stopping portfolio container..."
    compose down
    ok "Portfolio stopped successfully."
}

cmd_restart() {
    cmd_stop
    cmd_start "$@"
}

cmd_logs() {
    compose logs -f --tail 100 "$@"
}

cmd_status() {
    banner
    step "Checking container status..."
    compose ps
    echo ""
    if curl -s -f "http://localhost:${PORT:-3001}/" >/dev/null 2>&1; then
        ok "Application is healthy and responding at http://localhost:${PORT:-3001}"
    else
        warn "Application is not responding at http://localhost:${PORT:-3001} or still initializing."
    fi
}

cmd_doctor() {
    setup_env
    banner
    hr; echo -e "  ${BOLD}DIAGNOSTICS & SYSTEM AUDIT${NC}"; hr; echo ""
    check_prereqs
    check_port "$PORT"
    echo ""
    step "Inspecting project files..."
    for f in Dockerfile docker-compose.yml package.json next.config.ts; do
        if [[ -f "$f" ]]; then
            ok "Found $f"
        else
            fail "Missing critical file: $f"
        fi
    done
    echo ""
    cmd_status
}

cmd_local() {
    setup_env
    banner
    info "Starting local development server directly with Node/NPM..."
    if ! command -v npm >/dev/null 2>&1; then
        fail "NPM is not installed or not in current PATH."
    fi
    npm run dev
}

cmd_help() {
    echo -e "${BOLD}Portfolio — start_local.sh${NC}"
    echo ""
    echo "Usage: ./start_local.sh [command]"
    echo ""
    echo "Commands:"
    echo "  start [--fresh]   Build & start the portfolio container in background (default)"
    echo "  stop              Stop and remove running container"
    echo "  restart           Restart the container"
    echo "  logs              Stream container output logs"
    echo "  status            Check container and endpoint health status"
    echo "  doctor            Run preflight checks and diagnose setup"
    echo "  local             Run locally via 'npm run dev' without Docker"
    echo "  help              Show this help message"
}

# ── Dispatcher ────────────────────────────────────────────────────────────────
cmd="${1:-start}"
shift || true

case "$cmd" in
    start)              cmd_start "$@" ;;
    stop)               cmd_stop ;;
    restart)            cmd_restart "$@" ;;
    logs)               cmd_logs "$@" ;;
    status)             cmd_status ;;
    doctor)             cmd_doctor ;;
    local)              cmd_local ;;
    help|--help|-h)     cmd_help ;;
    *)                  echo -e "${RED}Unknown command: $cmd${NC}"; cmd_help; exit 1 ;;
esac

