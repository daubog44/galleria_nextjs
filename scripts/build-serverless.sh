#!/usr/bin/env bash
set -euo pipefail

npm exec -- vitest run

if [[ ${1:-build} == build ]]; then
    node scripts/check-schema.mjs
    if [[ ${CONTEXT:-} == production && ${INDEXNOW_KEY:-} =~ ^[0-9a-f]{32}$ ]]; then
        printf '%s' "$INDEXNOW_KEY" > "public/${INDEXNOW_KEY}.txt"
    fi
    npm run build
fi
