#!/bin/bash
# Tenkai conserve un volume par application. Le web et le worker partagent ce montage.
set -euo pipefail
umask 077
if [[ "$PRIVATE_STORAGE" != /data/private ]] || ! grep -q ' /data/private ' /proc/self/mountinfo; then
  echo 'Montage persistant /data/private absent.' >&2
  exit 1
fi
probe=$(mktemp "$PRIVATE_STORAGE/.probe.XXXXXX")
ln "$probe" "$probe.link"
unlink "$probe.link"
unlink "$probe"
command -v heif-convert >/dev/null
node ace migration:run --force
if [[ -n "${OWNER_EMAIL:-}" || -n "${OWNER_PASSWORD:-}" ]]; then
  node ace owner:create
  unset OWNER_EMAIL OWNER_PASSWORD
fi

# Si un des deux services s’arrête, redémarrer la paire via le superviseur de la plateforme.
# Le web garde les CPU disponibles. Le worker et ses enfants héritent du même cœur.
cpu=$(awk '/^Cpus_allowed_list:/{split($2,cores,/[-,]/);print cores[1]}' /proc/self/status)
taskset -c "$cpu" node ace worker &
worker=$!
node bin/server.js &
web=$!
shutdown() {
  trap - TERM INT
  kill -TERM "$web" "$worker" 2>/dev/null || true
  wait "$web" || true
  wait "$worker" || true
}
trap 'shutdown; exit 0' TERM INT
wait -n "$worker" "$web" || true
shutdown
exit 1
