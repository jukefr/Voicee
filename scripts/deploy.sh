#!/usr/bin/env bash
# Build locally and publish the static PWA to the VPS.
#
#   ./scripts/deploy.sh
#
# Static build  -> $VOICEE_HOST:$VOICEE_ROOT, served by Caddy at voicee.juke.fr
# Caddy snippet -> /etc/caddy/conf.d/voicee.caddy, updated only when changed
set -euo pipefail

HOST="${VOICEE_HOST:-kate@kate-vps}"
ROOT="${VOICEE_ROOT:-/srv/voicee}"

cd "$(dirname "$0")/.."

echo "-> build"
npm run build

echo "-> ensure remote directory $HOST:$ROOT"
ssh "$HOST" "sudo mkdir -p '$ROOT' && sudo chown -R \$(id -un):\$(id -gn) '$ROOT'"

echo "-> sync to $HOST:$ROOT"
rsync -az --delete --itemize-changes dist/ "$HOST:$ROOT/" | sed 's/^/   /'

# Keep the Caddy fragment in sync, and never reload into an invalid config.
LOCAL_SUM=$(sha256sum deploy/Caddyfile.voicee | cut -d' ' -f1)
REMOTE_SUM=$(ssh "$HOST" 'sudo sha256sum /etc/caddy/conf.d/voicee.caddy 2>/dev/null | cut -d" " -f1' || true)

if [ "$LOCAL_SUM" != "$REMOTE_SUM" ]; then
  echo "-> update Caddy fragment"
  scp -q deploy/Caddyfile.voicee "$HOST:/tmp/voicee.caddy"
  ssh "$HOST" 'set -e
    sudo cp /etc/caddy/conf.d/voicee.caddy /tmp/voicee.caddy.prev 2>/dev/null || true
    sudo install -m 644 /tmp/voicee.caddy /etc/caddy/conf.d/voicee.caddy
    if sudo caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; then
      sudo systemctl reload caddy
      echo "   caddy reloaded"
    else
      if [ -f /tmp/voicee.caddy.prev ]; then
        sudo cp /tmp/voicee.caddy.prev /etc/caddy/conf.d/voicee.caddy
      else
        sudo rm -f /etc/caddy/conf.d/voicee.caddy
      fi
      echo "   invalid Caddy config; reverted and not reloaded" >&2
      exit 1
    fi'
fi

echo "ok https://voicee.juke.fr"
