#!/usr/bin/env bash
set -euo pipefail
prefix="portfolio-ci-$(openssl rand -hex 6)"
export TENKAI_IMAGE="$prefix-app"
export WEB_BIND_PORT=0 WORKER_CONCURRENCY=1 UPLOAD_MAX_BYTES=1000000 MAIL_TRANSPORT=test
seed=$(openssl rand -hex 32)
stack() {
  local id="$1"
  shift
  APP_KEY="$seed-$id" DB_PASSWORD="$seed-db-$id" APP_URL="https://$id.example.test" \
    docker compose --env-file .env.example -p "$prefix-$id" -f compose.yaml -f tests/tenkai.yaml "$@"
}
cleanup() {
  for id in one two; do stack "$id" down -v || true; done
  docker image rm "$TENKAI_IMAGE" >/dev/null 2>&1 || true
}
trap cleanup EXIT
sql() { stack "$1" exec -T postgres psql -U portfolio -d portfolio -Atc "$2"; }
start_web() {
  stack "$1" up -d --no-deps --no-build --force-recreate --wait --wait-timeout 90 web
  curl -fsS "http://$(stack "$1" port web 3333)/ready" | grep -q '"worker":true'
}

docker build --target tenkai -t "$TENKAI_IMAGE" .
docker run --rm --network none -v "$PWD/tests:/app/tests:ro" \
  -v "$PWD/app/services/resend.ts:/app/app/services/resend.ts:ro" \
  "$TENKAI_IMAGE" node --test tests/resend.mjs
for id in one two; do
  stack "$id" up -d --wait postgres
  start_web "$id"
  test "$(sql "$id" 'SELECT count(*) FROM owners')" = 0
  export OWNER_EMAIL="$id@example.test" OWNER_PASSWORD="123456789"
  if stack "$id" exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create; then
    echo "Mot de passe trop court accepté" >&2
    exit 1
  fi
  test "$(sql "$id" 'SELECT count(*) FROM owners')" = 0
  export OWNER_PASSWORD="${seed:0:7}$id"
  stack "$id" exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  test "$(sql "$id" 'SELECT email FROM owners')" = "$OWNER_EMAIL"
done
sent=$(docker run --rm --network "container:$(stack two ps -q web)" \
  -v "$PWD/tests:/app/tests:ro" -e OWNER_EMAIL -e OWNER_PASSWORD -e UPLOAD_MAX_BYTES \
  "$TENKAI_IMAGE" node tests/upload.mjs http://127.0.0.1:3333)
read -r file digest <<< "$sent"
for attempt in {1..60}; do
  if [ "$(sql two "SELECT count(*) FROM file_jobs WHERE state = 'available'")" = 8 ]; then break; fi
  sleep 1
done
start_web two
test "$(sql two "SELECT count(*) FROM file_jobs WHERE state = 'available'")" = 8
test "$(stack two exec -T web sha256sum "/data/private/originals/$file" | cut -d' ' -f1)" = "$digest"
test "$(sql one 'SELECT count(*) FROM drawings')" = 0
stack one exec -T web test ! -e "/data/private/originals/$file"
if [ -n "${PUBLISH_IMAGE:-}" ]; then docker tag "$TENKAI_IMAGE" "$PUBLISH_IMAGE"; fi
