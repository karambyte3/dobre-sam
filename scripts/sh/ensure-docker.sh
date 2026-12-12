#!/usr/bin/env bash
# Source-ва се от start.sh. Проверява Docker, инсталира го при нужда, пуска daemon-а и задава DOCKER_CMD.

log() { printf '\033[1;32m[start]\033[0m %s\n' "$*"; }
err() { printf '\033[1;31m[start]\033[0m %s\n' "$*" >&2; }

OS="$(uname -s)"
SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then SUDO="sudo"; fi

install_docker() {
  case "$OS" in
    Linux)
      log "Docker не е намерен - инсталирам (официалния скрипт на get.docker.com, изисква sudo)..."
      if ! command -v curl >/dev/null 2>&1; then
        if command -v apt-get >/dev/null 2>&1; then $SUDO apt-get update && $SUDO apt-get install -y curl
        else err "Инсталирай curl и пусни скрипта отново."; exit 1; fi
      fi
      curl -fsSL https://get.docker.com | $SUDO sh
      $SUDO systemctl enable --now docker 2>/dev/null || $SUDO service docker start 2>/dev/null || true
      # За да се ползва docker без sudo след нов login
      if [ -n "${USER:-}" ]; then $SUDO usermod -aG docker "$USER" 2>/dev/null || true; fi
      ;;
    Darwin)
      if ! command -v brew >/dev/null 2>&1; then
        err "Липсва Homebrew. Инсталирай го от https://brew.sh или Docker Desktop от https://www.docker.com/products/docker-desktop/ и пусни скрипта отново."
        exit 1
      fi
      log "Docker не е намерен - инсталирам Docker Desktop през Homebrew..."
      brew install --cask docker
      ;;
    *)
      err "Неподдържана ОС ($OS). На Windows ползвай ./start.ps1"
      exit 1
      ;;
  esac
}

start_daemon() {
  log "Стартирам Docker daemon-а..."
  case "$OS" in
    Linux)  $SUDO systemctl start docker 2>/dev/null || $SUDO service docker start 2>/dev/null || true ;;
    Darwin) open -a Docker ;;
  esac
}

pick_docker_cmd() {
  if docker info >/dev/null 2>&1; then DOCKER_CMD="docker"; return 0; fi
  # напр. току-що добавен в групата docker, но сесията още не го знае
  if [ -n "$SUDO" ] && $SUDO docker info >/dev/null 2>&1; then DOCKER_CMD="$SUDO docker"; return 0; fi
  return 1
}

# --- 1. Има ли Docker? ---
if command -v docker >/dev/null 2>&1; then
  log "Docker е намерен: $(docker --version)"
else
  install_docker
  hash -r
  command -v docker >/dev/null 2>&1 || { err "Инсталацията на Docker не успя."; exit 1; }
fi

# --- 2. Работи ли daemon-ът? ---
DOCKER_CMD=""
if ! pick_docker_cmd; then
  start_daemon
  log "Чакам Docker да стартира (до 3 минути)..."
  for _ in $(seq 1 90); do
    pick_docker_cmd && break
    sleep 2
  done
fi
if [ -z "$DOCKER_CMD" ]; then
  err "Docker daemon-ът не е достъпен. На macOS отвори Docker Desktop и приеми лиценза, после пусни ./start.sh отново."
  exit 1
fi

# --- 3. Има ли Compose v2? ---
if ! $DOCKER_CMD compose version >/dev/null 2>&1; then
  err "Липсва 'docker compose' плъгинът. Инсталирай docker-compose-plugin (https://docs.docker.com/compose/install/)."
  exit 1
fi

log "Docker е готов ($DOCKER_CMD)."
