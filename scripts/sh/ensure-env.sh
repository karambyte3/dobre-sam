#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../.."

if [ -f .env ] && grep -q '^JWT_SECRET=' .env; then
  exit 0
fi

if command -v openssl >/dev/null 2>&1; then
  SECRET="$(openssl rand -hex 32)"
else
  SECRET="$(od -An -tx1 -N32 /dev/urandom | tr -d ' \n')"
fi

{
  echo "JWT_SECRET=$SECRET"
  echo "JWT_ALG=HS256"
} >> .env
echo "[start] Създадох .env с нов JWT_SECRET"
