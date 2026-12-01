#!/usr/bin/env bash
set -euo pipefail

npm exec -- vitest run

if [[ ${1:-build} == build ]]; then
    npm run build
fi
