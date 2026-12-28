#!/usr/bin/env bash
set -euo pipefail

export APP_KEY=$(openssl rand -hex 32)
export DB_PASSWORD=$(openssl rand -hex 24)
export WEB_BIND_PORT=0 APP_URL=http://127.0.0.1
export UPLOAD_MAX_BYTES=${UPLOAD_MAX_BYTES:-1000000}
export WORKER_CONCURRENCY=1
export MAIL_TRANSPORT=test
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
  curl -fsS "$url/" | grep -q 'gallery'
  curl -fsS "$url/ready" | grep -q '"worker":true'
}
sql() { compose exec -T postgres psql -U portfolio -d portfolio -Atc "$1"; }

if [ "${1:-}" = portfolios ]; then export STORAGE_BUDGET_BYTES=1000000 ADMIN_EMAIL=admin@example.test; fi
compose build web
if [ "${1:-}" = migration ]; then source tests/migration.sh; exit 0; fi
start
if [ "${1:-}" = portfolios ]; then
  export OWNER_EMAIL='test@example.test' OWNER_PASSWORD='test123456'
  compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  compose exec -T -e OWNER_DOMAIN=second.test -e OWNER_EMAIL=second@example.test web node ace owner:invite
  export INVITE_TOKEN=$(compose exec -T web cat /data/private/mail/2-invitation | tail -1 | cut -d'#' -f2)
  node tests/portfolios.mjs "$url"
  for attempt in {1..35}; do
    if [ "$(sql 'select count(*) from storage_alerts where sent_at is not null')" = 4 ]; then break; fi
    sleep 1
  done
  for threshold in 50 75 90 100; do
    compose exec -T web grep -q 'second.test' "/data/private/mail/storage-$threshold"
  done
  exit 0
fi
if [ "${1:-}" = gallery ]; then
  export OWNER_EMAIL='test@example.test' OWNER_PASSWORD='test123456'
  compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  export COMPOSE_PROJECT_NAME="$project"
  node tests/gallery.mjs "$url"
  test "$(curl -s -H 'Host: unknown.test' -o /dev/null -w '%{http_code}' "$url/")" = 404
  exit 0
fi
if [ "${1:-}" = queue ]; then source tests/queue.sh; exit 0; fi
check_upload() {
  export OWNER_EMAIL='rémy@example.test' OWNER_PASSWORD='test initial 123456'
  compose exec -T -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
  local sent id digest expected=8
  sent=$(node tests/upload.mjs "$url")
  read -r id digest <<< "$sent"
  test "$(compose exec -T web sha256sum "/data/private/originals/$id" | cut -d' ' -f1)" = "$digest"
  test "$(sql 'SELECT count(*) FROM drawings JOIN file_jobs ON id = file_id')" = "$expected"
  for attempt in {1..40}; do
    if [ "$(sql "SELECT count(*) FROM file_jobs WHERE state = 'available'")" = "$expected" ]; then break; fi
    sleep 0.5
  done
  test "$(sql "SELECT count(*) FROM file_jobs WHERE state = 'available'")" = "$expected"
  local versions
  versions=$(sql "SELECT json_object_agg(file_id, json_build_array(preview_key, sha256)) FROM file_jobs JOIN drawings ON file_id = id")
  compose exec -T -e VERSIONS="$versions" worker node --input-type=module < tests/previews.mjs
  test "$(compose exec -T web ls /data/private/incoming)" = ""
  test "$(sql "SELECT medium, is_public, favorite, drawn_on = CURRENT_DATE, title IS NULL, description IS NULL, created_at = updated_at FROM drawings JOIN file_jobs ON file_id = id WHERE id = 1")" = 'digital|f|f|t|t|t|t'
  test "$(compose exec -T web sha256sum /data/private/originals/1 | cut -d' ' -f1)" = "$(sql 'SELECT sha256 FROM drawings WHERE id = 1')"
  compose exec -T -e EXPECTED="$expected" web sh -ec '
    cd "$PRIVATE_STORAGE"
    test "$(ls originals | wc -l)" = "$EXPECTED"
    chmod 500 originals'
  node tests/upload.mjs "$url" failure
  test "$(sql 'SELECT count(*) FROM drawings')" = "$expected"
  test "$(sql 'SELECT count(*) FROM file_jobs')" = "$expected"
  compose exec -T web sh -ec '
    cd "$PRIVATE_STORAGE"
    chmod 700 originals
    echo incomplete > incoming/800
    ln incoming/800 originals/800
    ln originals/1 incoming/1
    touch -d "2 hours ago" incoming/800 incoming/1'
  compose restart worker
  for attempt in {1..30}; do
    if [ -z "$(compose exec -T web ls /data/private/incoming)" ]; then break; fi
    sleep 0.5
  done
  compose exec -T web sh -ec 'cd "$PRIVATE_STORAGE"; test -z "$(ls incoming)" && test ! -e originals/800 && test -s originals/1'
}
if [ "${1:-}" = upload ]; then check_upload; exit 0; fi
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
source tests/queue.sh
# P02 crée des travaux factices sans fiche, avec les mêmes identifiants.
sql 'DELETE FROM file_jobs WHERE file_id IN (1, 2, 3, 4)'
compose exec -T web sh -ec 'cd "$PRIVATE_STORAGE"; mv originals queue-fixtures; mv previews queue-previews'
check_upload
check_auth
compose stop worker
for attempt in {1..30}; do
  if curl -fsS "$url/ready" | grep -q '"worker":false'; then exit 0; fi
  sleep 1
done
echo "Le web ne signale pas l’arrêt du worker" >&2
exit 1
