#!/usr/bin/env bash
# Спира и премахва контейнерите. Данните (DB volume) се запазват.
# Допълнителни аргументи -> docker compose down, напр. ./stop.sh -v  (изтрива и базата!)
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

log() { printf '\033[1;32m[stop]\033[0m %s\n' "$*"; }

if ! command -v docker >/dev/null 2>&1; then
  log "Docker не е инсталиран - няма какво да спирам."; exit 0
fi

SUDO=""
if [ "$(id -u)" -ne 0 ] && command -v sudo >/dev/null 2>&1; then SUDO="sudo"; fi

if docker info >/dev/null 2>&1; then DOCKER_CMD="docker"
elif [ -n "$SUDO" ] && $SUDO docker info >/dev/null 2>&1; then DOCKER_CMD="$SUDO docker"
else
  log "Docker daemon-ът не работи - няма стартирани контейнери."; exit 0
fi

log "Спирам контейнерите..."
case "${1:-}" in
  --down)       $DOCKER_CMD compose down ;;
  -v|--volumes) $DOCKER_CMD compose down -v ;;   # изтрива и базата!
  *)            $DOCKER_CMD compose stop ;;
esac
log "Приложението е спряно."
