#!/usr/bin/env bash
set -euo pipefail

# Usage: ./deploy.sh user@your-server-ip /var/www/royal-weather-project
REMOTE=${1:-}
REMOTE_DIR=${2:-/var/www/royal-weather-project}
if [ -z "$REMOTE" ]; then
  echo "Usage: $0 user@host [remote_dir]"
  exit 1
fi

echo "Syncing files to $REMOTE:$REMOTE_DIR"
rsync -avz --exclude '.env' --exclude '.venv' --exclude 'node_modules' ./ $REMOTE:$REMOTE_DIR

echo "Restarting service on remote"
ssh $REMOTE "sudo systemctl daemon-reload && sudo systemctl restart royalweather.service"

echo "Deployed."
