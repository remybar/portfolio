# Exécuté par persistence.sh dans son projet Compose isolé.
job() { compose exec -T web node ace file:job "$@"; }
await_state() {
  for attempt in {1..40}; do
    if [ "$(sql "SELECT state FROM file_jobs WHERE file_id = '$1'")" = "$2" ]; then return; fi
    sleep 0.5
  done
  echo "État $2 non atteint pour $1" >&2
  exit 1
}

write_image() {
  compose exec -T web sh -c 'cat > "$PRIVATE_STORAGE/originals/$1"' sh "$1" < tests/sample.heic
}
bytes=$(wc -c < tests/sample.heic | tr -d ' ')

compose stop worker
compose exec -T web sh -c 'cd "$PRIVATE_STORAGE" && mkdir originals && mkfifo originals/1'
job enqueue 1
await_state 1 pending
compose start worker
await_state 1 processing
write_image 3
job enqueue 3
sleep 6
await_state 3 pending
test "$(sql "SELECT attempts FROM file_jobs WHERE file_id = 1")" = 1
abandoned=$(compose exec -T web ls /data/private/previews/1)
test -n "$abandoned"
compose kill -s SIGKILL worker
compose exec -T web sh -c 'cd "$PRIVATE_STORAGE" && unlink originals/1'
write_image 1
compose start worker
await_state 1 available
await_state 3 available
test "$(compose exec -T web ls /data/private/previews/1)" = "$(sql 'SELECT preview_key FROM file_jobs WHERE file_id = 1')"
compose exec -T web /usr/bin/test ! -e "/data/private/previews/1/$abandoned"
test "$(sql 'SELECT attempts, byte_size FROM file_jobs WHERE file_id = 1')" = "2|$bytes"

compose exec -T web sh -c 'head -c 400 > "$PRIVATE_STORAGE/originals/2"' < tests/sample.heic
job enqueue 2
await_state 2 failed
test "$(sql 'SELECT attempts FROM file_jobs WHERE file_id = 2')" = 3
test -z "$(compose exec -T web ls /data/private/previews/2)"
write_image 2
job enqueue 2
await_state 2 failed
job retry 2
await_state 2 available
reservation=$(sql 'SELECT claimed_at FROM file_jobs WHERE file_id = 2')
job retry 2
job enqueue 2
test "$(sql 'SELECT state, attempts, byte_size, claimed_at FROM file_jobs WHERE file_id = 2')" = "available|1|$bytes|$reservation"

# Arrêt brutal pendant la dernière tentative, après la première écriture.
compose exec -T web sh -ec '
  cd "$PRIVATE_STORAGE"
  mkdir -p previews/4/abandoned
  echo partial > previews/4/abandoned/200.webp'
sql "INSERT INTO file_jobs(file_id, state, attempts, claimed_at)
     VALUES (4, 'processing', 3, now() - interval '1 minute')"
await_state 4 failed
compose exec -T web sh -ec 'test ! -e "$PRIVATE_STORAGE/previews/4/abandoned"'
