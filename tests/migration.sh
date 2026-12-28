# Sourcé exclusivement par persistence.sh sur le projet éphémère.
[[ "$project" =~ ^portfolio-test-[0-9a-f]{12}$ ]] || exit 1
compose up -d --wait postgres
# Les fichiers déplacés appartiennent à cette unique couche de conteneur jetable.
compose run --rm --no-deps --user root migrate sh -ec '
  mv database/migrations/179800000000[89]* /tmp/
  node ace migration:run --force'
export OWNER_EMAIL=one@example.test OWNER_PASSWORD=first-test-password
compose run --rm --no-deps -e OWNER_EMAIL -e OWNER_PASSWORD web node ace owner:create
key=4c631e5d-6948-402c-8315-485c2ae38632
compose run --rm --no-deps -T web node --input-type=module - "$key" <<'JS'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
const folder='/data/private/previews/1/'+process.argv[2]
await mkdir(folder,{recursive:true})
await mkdir('/data/private/originals',{recursive:true})
const png=await sharp({create:{width:256,height:200,channels:3,background:'blue'}}).png().toBuffer()
await sharp(png).png().toFile('/data/private/originals/1')
for(const n of [200,600,1920,3840])await sharp(png).resize(n,n,{fit:'inside',withoutEnlargement:true}).webp().toFile(folder+'/'+n+'.webp')
JS
digest=$(compose run --rm --no-deps -T web sha256sum /data/private/originals/1 | cut -d' ' -f1)
bytes=$(compose run --rm --no-deps -T web stat -c '%s' /data/private/originals/1)
sql "UPDATE owners SET settings='{\"indexing\":true}';
 INSERT INTO collections(title,is_public,cover) VALUES('Série',true,1);
 INSERT INTO drawings(title,sha256,format,byte_size,source_id,group_id,tags,is_public,position)
 VALUES('Lune','$digest','png',$bytes,1,1,'{ciel}',true,1);
 INSERT INTO file_jobs(file_id,state,byte_size,preview_key,width,height) VALUES(1,'available',$bytes,'$key',256,200);"
snapshot="SELECT email,password,settings,d.id,d.title,d.sha256,d.tags,d.is_public,d.group_id,c.title,c.is_public,c.cover,j.preview_key FROM owners CROSS JOIN drawings d JOIN collections c ON c.id=d.group_id JOIN file_jobs j ON j.file_id=d.source_id"
before=$(sql "$snapshot")
compose exec -T postgres pg_dump -U portfolio -Fc -f /var/lib/postgresql/v1.dump portfolio
compose run --rm --no-deps -T web tar -C /data/private -cf /data/private/fixture.tar originals previews
start
test "$(sql "$snapshot")" = "$before"
test "$(compose exec -T web sha256sum /data/private/originals/1 | cut -d' ' -f1)" = "$digest"
test "$(sql 'SELECT preview_bytes>0 FROM file_jobs')" = t
curl -fsS "$url/dessins/1/lune" | grep -q 'Lune'
curl -fsS "$url/images/1/600/$key" >/dev/null
test "$(curl -s -o /dev/null -w '%{http_code}' "$url/images/1/3840/$key")" = 404
compose exec -T postgres createdb -U portfolio rollback
compose exec -T postgres pg_restore -U portfolio -e -d rollback /var/lib/postgresql/v1.dump
test "$(compose exec -T postgres psql -U portfolio -d rollback -Atc "$snapshot")" = "$before"
compose exec -T web sh -ec 'mkdir /tmp/restored && tar -C /tmp/restored -xf /data/private/fixture.tar && diff -r /data/private/originals /tmp/restored/originals && diff -r /data/private/previews /tmp/restored/previews'
echo "Migration V1, URL, droits, empreinte et restauration vérifiés."
