#!/usr/bin/env bash
# Comparaison locale sur deux lots synthétiques. Aucun accès aux projets déployés.
set -euo pipefail
export APP_KEY=$(openssl rand -hex 32) DB_PASSWORD=$(openssl rand -hex 24)
export WEB_BIND_PORT=0 WORKER_CONCURRENCY=1 MAIL_TRANSPORT=test APP_URL=http://127.0.0.1
prefix="portfolio-bench-$(openssl rand -hex 6)"
old=$(mktemp -d)
git archive a71e1ef | tar -xf - -C "$old"
stack(){
  local version="$1" dir="$old"
  shift
  if [ "$version" = shared ];then dir="$PWD";fi
  docker compose -p "$prefix-$version" -f "$dir/compose.yaml" --env-file "$dir/.env.example" "$@"
}
db(){ stack "$1" exec -T postgres psql -v ON_ERROR_STOP=1 -At -U portfolio -c "$2"; }
finish(){
  for name in one two shared;do
    stack "$name" down -v || true
    docker image rm "$prefix-$name-app" >/dev/null 2>&1 || true
  done
}
trap finish EXIT
for name in one two shared;do
  stack "$name" up --build -d --wait
  db "$name" "insert into owners (id,email,password) values (1,'one@example.test','unused')"
  if [ "$name" = shared ];then
    db shared "insert into owners (id,email,password,domain) values (2,'two@example.test','unused','two.test')"
  fi
  stack "$name" exec -T worker node --input-type=module <<'JS'
import sharp from 'sharp'
import {mkdir,writeFile} from 'node:fs/promises'
await mkdir('/data/private/originals',{recursive:true})
const image=await sharp({create:{width:6000,height:4000,channels:3,background:'#7f6a90'}}).jpeg().toBuffer()
for(let i=1;i<=7;i++)await writeFile('/data/private/originals/'+i,image)
JS
done
sample(){
  echo "Mesure $1"
  docker stats --no-stream --format '{{.Name}} {{.MemUsage}} {{.CPUPerc}}' $(docker ps --filter "name=$prefix" -q)
}
enqueue(){
  local col="" value=""
  if [ "$1" = shared ];then col=",owner_id";value=",case when n>4 then 2 else 1 end";fi
  db "$1" "insert into drawings(id,source_id,sha256,format,byte_size$col) select n,n,md5(n::text),'jpeg',1$value from generate_series($2,$3) n;
    insert into file_jobs(file_id) select generate_series($2,$3)"
}
sample repos
enqueue shared 1 1
sample grande
for i in {1..60};do [ "$(db shared "select count(*) from file_jobs where state='available'")" = 1 ] && break; sleep 1; done
enqueue one 2 4 & one=$!
enqueue two 2 4 & two=$!
enqueue shared 2 7
wait "$one" "$two"
sample lots
for name in shared one two;do
  for i in {1..90};do [ "$(db "$name" "select count(*) from file_jobs where state!='available'")" = 0 ] && break; sleep 1; done
  test "$(db "$name" "select count(*) from file_jobs where state!='available'")" = 0
  echo "Pic $name"
  stack "$name" exec -T worker cat /sys/fs/cgroup/memory.peak
done
order=$(db shared "select string_agg(owner_id::text,',' order by claimed_at) from file_jobs join drawings on id=file_id")
echo "Ordre $order"
test "$order" = '1,2,1,2,1,2,1'
