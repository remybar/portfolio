#!/usr/bin/env bash
set -euo pipefail

export APP_KEY=$(openssl rand -hex 32)
export DB_PASSWORD=$(openssl rand -hex 24)
export WEB_BIND_PORT=0
export WORKER_CONCURRENCY=2
project="portfolio-test-$(openssl rand -hex 6)"
compose() { docker compose --env-file .env.example -p "$project" "$@"; }
cleanup() {
  if [ "$?" -ne 0 ]; then compose logs --tail 40; fi
  compose down -v
  docker image rm "$project-app" >/dev/null 2>&1 || true
}
trap cleanup EXIT
start() {
  compose up -d --force-recreate --wait --wait-timeout 90
  url="http://$(compose port web 3333)"
  curl -fsS "$url/" | grep -q 'status'
  curl -fsS "$url/ready" | grep -q '"worker":true'
}
sql() { compose exec -T postgres psql -U portfolio -d portfolio -Atc "$1"; }

compose build web
start
if [ "${1:-}" = queue ]; then source tests/queue.sh; exit 0; fi
check_auth() {
  local email='rémy@example.test' password='test initial 123456'
  local other_email='other@example.test' other_password='test modifié 654321'
  OWNER_EMAIL="$email" OWNER_PASSWORD="$password" \
    compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  OWNER_EMAIL="$other_email" OWNER_PASSWORD="$other_password" \
    compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  OWNER_EMAIL="$email" OWNER_PASSWORD="$password" \
    OTHER_EMAIL="$other_email" OTHER_PASSWORD="$other_password" node tests/auth.mjs "$url"
}
if [ "${1:-}" = auth ]; then check_auth; exit 0; fi
sql "CREATE TABLE witness (value text); INSERT INTO witness VALUES ('p01')"
compose exec -T web sh -c 'echo p01 > "$PRIVATE_STORAGE/witness"'
start
test "$(sql 'SELECT value FROM witness')" = p01
for service in web worker; do
  test "$(compose exec -T "$service" sh -c 'cat "$PRIVATE_STORAGE/witness"')" = p01
done
test "$(curl -s -o /dev/null -w '%{http_code}' "$url/witness")" = 404
check_auth
source tests/queue.sh
compose stop worker
for attempt in {1..30}; do
  if curl -fsS "$url/ready" | grep -q '"worker":false'; then exit 0; fi
  sleep 1
done
echo "Le web ne signale pas l’arrêt du worker" >&2
exit 1
