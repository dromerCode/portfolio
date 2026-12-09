#!/usr/bin/env bash
# Regenera site/assets/cv/cv-{es,en}.pdf (A4, 1 página) a partir de tools/cv/cv-{es,en}.html.
set -euo pipefail
cd "$(dirname "$0")/.."
export NODE_PATH="${NODE_PATH:-$HOME/.local/lib/node_modules/@playwright/cli/node_modules}"

python3 -m http.server 8766 >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER' EXIT
sleep 1

node tools/make-cv.cjs
