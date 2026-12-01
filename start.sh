#!/bin/bash
set -e

if [ -f .env ]; then
  set -a
  source .env
  set +a
fi

# Build first so an image build failure leaves the running site in place.
docker compose build app

# Keep existing services and persistent data in place during an app release.
docker compose up -d --no-recreate --wait db
docker compose up -d --no-recreate traefik umami
docker compose up -d --no-deps app

./setup-umami.sh
