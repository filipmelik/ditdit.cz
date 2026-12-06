#!/bin/sh
# Local deploy: build in a container, then rsync ./dist to the VPS.
# Settings can be overridden by environment variables.
set -e
cd "$(dirname "$0")/.."

DEPLOY_HOST="${DEPLOY_HOST:-root@shihan.melik.cloud}"
DEPLOY_PATH="${DEPLOY_PATH:-/srv/websitestuff/nginx/ditdit}"
DEPLOY_KEY="${DEPLOY_KEY:-$HOME/.ssh/id_rsa-shihan-root}"
COMPOSE="${COMPOSE:-docker compose}"
command -v docker >/dev/null 2>&1 || COMPOSE="podman compose"

echo "Building…"
$COMPOSE run --rm build

echo "Uploading to $DEPLOY_HOST:$DEPLOY_PATH"
rsync -e "ssh -i $DEPLOY_KEY" -rlvzc --delete --exclude ".DS_Store" \
  ./dist/ "$DEPLOY_HOST:$DEPLOY_PATH/"

echo "Fixing permissions"
ssh -i "$DEPLOY_KEY" "$DEPLOY_HOST" "chgrp -R webgroup '$DEPLOY_PATH' && chown -R webuser '$DEPLOY_PATH'"

echo "Done: https://ditdit.cz/"
