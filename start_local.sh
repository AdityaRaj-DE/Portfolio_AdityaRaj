#!/usr/bin/env bash
# =============================================================================
# start_local.sh — Portfolio Aditya Raj local & container startup management.
#
# Commands:
#   ./start_local.sh                 Start dev container with live hot-reload (Port: 3001)
#   ./start_local.sh dev [--fresh]   Start dev container with live hot-reload
#   ./start_local.sh prod [--fresh]  Build & start production container
#   ./start_local.sh stop            Stop running containers
#   ./start_local.sh restart         Restart dev container
#   ./start_local.sh logs            View and follow container logs
#   ./start_local.sh status          Check health and container status
#   ./start_local.sh doctor          Preflight check (Docker, ports, files)
#   ./start_local.sh local           Run locally with node/npm without Docker (Port: 3001)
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
export DOCKER_BUILDKIT=1
export COMPOSE_DOCKER_CLI_BUILD=1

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
compose_dev() {
    compose -f docker-compose.dev.yml "$@"
}

cmd_dev() {
    setup_env
    banner
    check_prereqs
    check_port "$PORT"

    local fresh=false
    local force_build=false
    for arg in "$@"; do
        if [[ "$arg" == "--fresh" ]]; then
            fresh=true
        elif [[ "$arg" == "--build" ]]; then
            force_build=true
        fi
    done

    # Ensure production container isn't holding the same port
    compose down --remove-orphans >/dev/null 2>&1 || true

    hr
    if [[ "$fresh" == "true" ]]; then
        info "Running clean dev build (no-cache)..."
        compose_dev build --no-cache
    elif [[ "$force_build" == "true" ]] || ! docker image inspect portfolio-frontend:dev >/dev/null 2>&1; then
        step "Building dev image (first run or --build)..."
        compose_dev build
    else
        info "Using cached dev image (pass --build after package.json changes)."
    fi

    step "Starting dev container..."
    compose_dev up -d --wait --wait-timeout 60
    cleanup_docker_junk

    hr
    ok "Portfolio dev server is running with live hot-reload!"
    echo -e "   🌐 URL:         ${BOLD}${GREEN}http://localhost:${PORT}${NC}"
    echo -e "   📦 Container:   ${BOLD}portfolio-frontend-dev${NC}"
    echo -e "   📋 View logs:   ${DIM}./start_local.sh logs${NC}"
    echo -e "   🛑 Stop:        ${DIM}./start_local.sh stop${NC}"
    hr
}

cmd_prod() {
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

    compose_dev down --remove-orphans >/dev/null 2>&1 || true

    hr
    if [[ "$fresh" == "true" ]]; then
        info "Running clean production build (no-cache)..."
        compose build --no-cache
    else
        step "Building / updating production container..."
        compose build
    fi

    step "Starting production container..."
    compose up -d --wait --wait-timeout 60
    cleanup_docker_junk

    hr
    ok "Portfolio production container is up and running!"
    echo -e "   🌐 URL:         ${BOLD}${GREEN}http://localhost:${PORT}${NC}"
    echo -e "   📦 Container:   ${BOLD}portfolio-frontend${NC}"
    echo -e "   📋 View logs:   ${DIM}./start_local.sh logs${NC}"
    echo -e "   🛑 Stop:        ${DIM}./start_local.sh stop${NC}"
    hr
}

cleanup_docker_junk() {
    step "Cleaning unused containers, dangling images, volumes, and stale cache..."
    docker container prune -f >/dev/null 2>&1 || true
    docker image prune -f >/dev/null 2>&1 || true
    docker volume prune -f >/dev/null 2>&1 || true
    docker builder prune -f --filter "until=24h" >/dev/null 2>&1 || true
}

cmd_clean() {
    banner
    check_prereqs
    local deep=false
    for arg in "$@"; do
        if [[ "$arg" == "--all" ]]; then
            deep=true
        fi
    done

    step "Stopping and removing project containers..."
    compose_dev down --remove-orphans --volumes >/dev/null 2>&1 || true
    compose down --remove-orphans --volumes >/dev/null 2>&1 || true

    step "Pruning stopped containers, dangling images, and unused volumes..."
    docker container prune -f
    docker image prune -f
    docker volume prune -f

    if [[ "$deep" == "true" ]]; then
        step "Deep-cleaning unused images and Docker build cache (--all)..."
        docker image prune -af
        docker builder prune -af
    else
        step "Pruning stale build cache (>24h)..."
        docker builder prune -f --filter "until=24h"
    fi

    ok "Docker cleanup complete!"
}

cmd_stop() {
    banner
    step "Stopping portfolio containers..."
    compose_dev down --remove-orphans >/dev/null 2>&1 || true
    compose down --remove-orphans >/dev/null 2>&1 || true
    cleanup_docker_junk
    ok "Portfolio stopped and cleaned up."
}

cmd_restart() {
    local rebuild=false
    for arg in "$@"; do
        if [[ "$arg" == "--fresh" || "$arg" == "--build" ]]; then
            rebuild=true
        fi
    done

    if [[ "$rebuild" == "false" ]] && docker ps -a --filter "name=^portfolio-frontend-dev$" --format "{{.ID}}" | grep -q .; then
        setup_env
        banner
        step "Fast-restarting dev container (keeping .next cache)..."
        compose_dev restart
        cleanup_docker_junk
        ok "Portfolio dev server restarted at http://localhost:${PORT}"
        return
    fi

    cmd_stop
    cmd_dev "$@"
}

cmd_logs() {
    if docker ps --filter "name=portfolio-frontend-dev" --format "{{.ID}}" | grep -q .; then
        compose_dev logs -f --tail 100 "$@"
    else
        compose logs -f --tail 100 "$@"
    fi
}

cmd_status() {
    banner
    step "Checking container status..."
    compose_dev ps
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
    info "Starting local development server directly with Node/NPM on port ${PORT}..."
    if ! command -v npm >/dev/null 2>&1; then
        fail "NPM is not installed or not in current PATH."
    fi
    npm run dev -- -p "$PORT"
}

cmd_help() {
    echo -e "${BOLD}Portfolio — start_local.sh${NC}"
    echo ""
    echo "Usage: ./start_local.sh [command]"
    echo ""
    echo "Commands:"
    echo "  dev [--fresh]     Start dev container with live hot-reload (default)"
    echo "  prod [--fresh]    Build & start production container"
    echo "  stop              Stop and remove running containers"
    echo "  restart           Restart the dev container"
    echo "  logs              Stream container output logs"
    echo "  status            Check container and endpoint health status"
    echo "  doctor            Run preflight checks and diagnose setup"
    echo "  local             Run locally via 'npm run dev' without Docker"
    echo "  clean [--all]     Remove stale containers, dangling images, volumes (--all wipes cache)"
    echo "  help              Show this help message"
}

# ── Dispatcher ────────────────────────────────────────────────────────────────
cmd="${1:-dev}"
shift || true

case "$cmd" in
    dev|start)          cmd_dev "$@" ;;
    prod)               cmd_prod "$@" ;;
    stop)               cmd_stop ;;
    restart)            cmd_restart "$@" ;;
    logs)               cmd_logs "$@" ;;
    status)             cmd_status ;;
    doctor)             cmd_doctor ;;
    local)              cmd_local ;;
    clean)              cmd_clean "$@" ;;
    help|--help|-h)     cmd_help ;;
    *)                  echo -e "${RED}Unknown command: $cmd${NC}"; cmd_help; exit 1 ;;
esac

