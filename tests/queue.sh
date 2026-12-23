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

compose stop worker
compose exec -T web sh -c 'cd "$PRIVATE_STORAGE" && mkdir originals && mkfifo originals/1'
job enqueue 1
await_state 1 pending
compose start worker
await_state 1 processing
compose exec -T web sh -c 'printf parallel > "$PRIVATE_STORAGE/originals/3"'
job enqueue 3
await_state 3 available
sleep 6
test "$(sql "SELECT attempts FROM file_jobs WHERE file_id = 1")" = 1
compose kill -s SIGKILL worker
compose exec -T web sh -c 'cd "$PRIVATE_STORAGE" && unlink originals/1 && printf test > originals/1'
compose start worker
await_state 1 available
test "$(sql 'SELECT attempts, byte_size FROM file_jobs WHERE file_id = 1')" = '2|4'

job enqueue 2
await_state 2 failed
test "$(sql 'SELECT attempts FROM file_jobs WHERE file_id = 2')" = 3
compose exec -T web sh -c 'printf retry > "$PRIVATE_STORAGE/originals/2"'
job enqueue 2
await_state 2 failed
job retry 2
await_state 2 available
reservation=$(sql 'SELECT claimed_at FROM file_jobs WHERE file_id = 2')
job retry 2
job enqueue 2
test "$(sql 'SELECT state, attempts, byte_size, claimed_at FROM file_jobs WHERE file_id = 2')" = "available|1|5|$reservation"
