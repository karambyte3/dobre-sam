#!/usr/bin/env bash
# Спира приложението: ./stop.sh   (./stop.sh -v изтрива и базата данни)
exec bash "$(dirname "${BASH_SOURCE[0]}")/scripts/sh/stop-app.sh" "$@"
