#!/usr/bin/env bash
set -euo pipefail

project_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
deploy_mode=${1:-preview}
: "${NETLIFY_SITE_ID:?Imposta NETLIFY_SITE_ID per la galleria}"

case "$deploy_mode" in
    preview) deploy_args=(--alias verifica) ;;
    production) deploy_args=(--prod) ;;
    *) printf 'Uso: bash scripts/deploy-serverless.sh [preview|production]\n' >&2; exit 2 ;;
esac

stage=$(mktemp -d "${TMPDIR:-/tmp}/galleria-deploy.XXXXXX")
trap 'rm -rf "$stage"' EXIT
rsync -a --exclude='/.git/' --exclude='/.next/' --exclude='/.netlify/' \
    --exclude='/node_modules/' --exclude='/.env*' --exclude='*.tsbuildinfo' \
    --exclude='/src/db/data/' --exclude='/letsencrypt/' --exclude='/public/sitedata/' \
    "$project_root/" "$stage/"

cd "$stage"
npm ci --no-audit --no-fund
if [[ $(uname -s) == Darwin ]]; then
    # Keep macOS dependencies for the build and include sharp for Netlify's Linux functions.
    for package in @img/sharp-linux-x64 @img/sharp-libvips-linux-x64; do
        version=$(node -p 'require("./node_modules/sharp/package.json").optionalDependencies[process.argv[1]]' "$package")
        archive=$(npm pack "$package@$version" --silent)
        mkdir -p "node_modules/$package"
        tar -xzf "$archive" --strip-components=1 -C "node_modules/$package"
        rm "$archive"
    done
fi
npx --yes netlify-cli@27.22.0 deploy --site "$NETLIFY_SITE_ID" --build --context production "${deploy_args[@]}"
