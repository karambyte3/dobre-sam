#!/usr/bin/env bash
# One command: ./start.sh
#   ./start.sh --rebuild   force an image rebuild and a fresh node_modules volume
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

REBUILD=0
if [ "${1:-}" = "--rebuild" ]; then REBUILD=1; shift; fi

# 1) Docker: check / install / start (sets $DOCKER_CMD)
# shellcheck source=scripts/sh/ensure-docker.sh
source scripts/sh/ensure-docker.sh

# 2) .env with JWT_SECRET (generated only if missing)
bash scripts/sh/ensure-env.sh

# 3) Rebuild only when dependencies, Dockerfiles or the Prisma schema changed
WATCHED=()
for f in client/package.json client/package-lock.json client/Dockerfile \
         server/package.json server/package-lock.json server/Dockerfile \
         server/prisma/schema.prisma; do
  if [ -f "$f" ]; then WATCHED+=("$f"); fi
done
if command -v sha256sum >/dev/null 2>&1; then
  HASH="$(cat "${WATCHED[@]}" | sha256sum | cut -d' ' -f1)"
else
  HASH="$(cat "${WATCHED[@]}" | shasum -a 256 | cut -d' ' -f1)"
fi
OLD=""
if [ -f .build-hash ]; then OLD="$(cat .build-hash)"; fi

if [ "$REBUILD" -eq 1 ] || [ "$HASH" != "$OLD" ]; then
  printf '\033[1;32m[start]\033[0m First run or dependencies changed - building images...\n'
  $DOCKER_CMD compose up -d --build --renew-anon-volumes "$@"
else
  printf '\033[1;32m[start]\033[0m Nothing changed - starting the existing containers...\n'
  $DOCKER_CMD compose up -d "$@"
fi
printf '%s' "$HASH" > .build-hash

# 4) Wait until the app answers, then open the browser
printf '\033[1;32m[start]\033[0m Waiting for the app to be ready...\n'
URL="http://localhost:5173"
ready=0
if command -v curl >/dev/null 2>&1; then
  for _ in $(seq 1 90); do
    if curl -s -o /dev/null --max-time 2 http://localhost:3001 && curl -s -o /dev/null --max-time 2 "$URL"; then
      ready=1; break
    fi
    sleep 2
  done
else
  ready=1
fi

if [ "$ready" -eq 1 ]; then
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then open "$URL" || true
  fi
  printf '\033[1;32m[start]\033[0m Ready: %s  (backend: http://localhost:3001)\n' "$URL"
else
  printf '\033[1;33m[start]\033[0m The app is still starting. Check the logs: %s compose logs -f\n' "$DOCKER_CMD"
fi

echo
echo "  Logs:  $DOCKER_CMD compose logs -f     (Ctrl+C leaves the logs, the app keeps running)"
echo "  Stop:  ./stop.sh"