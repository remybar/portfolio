import { statfs, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import db from '@adonisjs/lucid/services/db'
import { check, limit, maxBytes, root, serialize, type Tx } from '#services/gallery'
import { ownerId, primary } from '#services/portfolio'
import { sendWithResend } from '#services/resend'

const budget = Number(process.env.STORAGE_BUDGET_BYTES || 30_000_000_000)
const floor = Number(process.env.STORAGE_RESERVE_BYTES || 5_000_000_000)
if (![budget, floor].every((n) => Number.isSafeInteger(n) && n > 0))
  throw Error('Budget ou réserve invalide')

async function usage(trx: Tx) {
  const { rows } = await trx.rawQuery(`
    SELECT o.id, o.domain, coalesce(sum(d.byte_size),0) as originals,
      coalesce(sum(j.preview_bytes),0) as previews
    FROM owners o LEFT JOIN drawings d ON d.owner_id=o.id
    LEFT JOIN file_jobs j ON j.file_id=d.source_id GROUP BY o.id ORDER BY o.id`)
  return rows.map(
    (r: { id: number; domain: string | null; originals: string; previews: string }) => ({
      id: r.id,
      domain: r.domain || primary.hostname,
      originals: Number(r.originals),
      previews: Number(r.previews),
    })
  ) as { id: number; domain: string; originals: number; previews: number }[]
}
export async function storage(trx: Tx) {
  const owners = await usage(trx)
  const { originals, previews } = owners.find((o) => o.id === ownerId())!
  const used = owners.reduce((n, o) => n + o.originals + o.previews, 0)
  const disk = await statfs(root)
  const { rows } = await trx.rawQuery(
    'select coalesce(sum(bytes),0) reserved from upload_reservations where expires_at>now()'
  )
  const available = Math.max(
    0,
    Math.min(budget - used, disk.bavail * disk.bsize - floor) - Number(rows[0].reserved)
  )
  return { originals, previews, available }
}
type Entry = { key: string; size: number }
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
export async function reserve(files: Entry[]) {
  check(Array.isArray(files) && files.length > 0 && files.length <= limit)
  check(
    files.every(
      (f) =>
        f &&
        typeof f.key === 'string' &&
        uuid.test(f.key) &&
        Number.isSafeInteger(f.size) &&
        f.size > 0 &&
        f.size <= maxBytes
    )
  )
  check(new Set(files.map((f) => f.key.toLowerCase())).size === files.length)
  return db.transaction(async (trx) => {
    await serialize(trx)
    await trx.from('upload_reservations').whereRaw('expires_at<=now()').delete()
    const keys = files.map((f) => f.key)
    const owner = ownerId()
    const saved = await trx
      .from('drawings')
      .where('owner_id', owner)
      .whereIn('request_id', keys)
      .select('request_id')
    const pending = files.filter((f) => !saved.some((d) => d.request_id === f.key.toLowerCase()))
    const reserved = await trx
      .from('upload_reservations')
      .where('owner_id', owner)
      .whereIn('key', keys)
    for (const f of reserved)
      check(
        Number(f.bytes) === files.find((e) => e.key.toLowerCase() === f.key)?.size,
        'Taille modifiée.',
        409
      )
    const fresh = pending.filter((f) => !reserved.some((r) => r.key === f.key.toLowerCase()))
    const required = fresh.reduce((n, f) => n + f.size, 0)
    const { available } = await storage(trx)
    check(
      required <= available,
      'Espace insuffisant. Il faut ' +
        (required / 1e6).toFixed(2) +
        ' Mo pour ' +
        (available / 1e6).toFixed(2) +
        ' Mo disponibles. Réduisez la sélection.',
      507
    )
    if (pending.length)
      await trx
        .table('upload_reservations')
        .insert(
          pending.map((f) => ({
            owner_id: owner,
            key: f.key,
            bytes: f.size,
            expires_at: trx.raw("now()+interval '1 hour'"),
          }))
        )
        .onConflict(['owner_id', 'key'])
        .merge()
    return { available: available - required }
  })
}
export async function release(keys: string[], trx: Tx | typeof db = db) {
  check(Array.isArray(keys) && keys.length <= limit && keys.every((k) => uuid.test(k)))
  await trx.from('upload_reservations').where('owner_id', ownerId()).whereIn('key', keys).delete()
}
export async function startUpload(key: string | null, bytes: number) {
  const ticket = key || randomUUID()
  await reserve([{ key: ticket, size: bytes }])
  return ticket
}
export async function consume(trx: Tx, key: string, bytes: number) {
  const reservation = await trx
    .from('upload_reservations')
    .where({ owner_id: ownerId(), key })
    .whereRaw('expires_at>clock_timestamp()')
    .forUpdate()
    .first()
  check(
    reservation && Number(reservation.bytes) >= bytes,
    'Réservation expirée. Relancez le transfert.',
    409
  )
  await release([key], trx)
}

export async function notifyStorage() {
  const to = process.env.ADMIN_EMAIL
  if (!to) return
  await db.transaction(async (trx) => {
    const lock = await trx.rawQuery('select pg_try_advisory_xact_lock(-76545) acquired')
    if (!lock.rows[0].acquired) return
    const owners = await usage(trx)
    const used = owners.reduce((n, o) => n + o.originals + o.previews, 0)
    const percent = (used * 100) / budget
    await trx.from('storage_alerts').where('threshold', '>', Math.floor(percent)).delete()
    for (const threshold of [50, 75, 90, 100]) {
      if (percent < threshold || (await trx.from('storage_alerts').where({ threshold }).first()))
        continue
      const subject = 'portfolio · seuil de stockage ' + threshold + ' % atteint'
      const text =
        subject +
        '\n' +
        used +
        ' / ' +
        budget +
        ' octets\n' +
        owners.map((o) => o.domain + ' · ' + (o.originals + o.previews) + ' octets').join('\n')
      await trx.table('storage_alerts').insert({ threshold, message: text })
    }
  })
  // Une livraison réussie reste acquise en cas de panne au seuil suivant.
  const pending = await db.from('storage_alerts').whereNull('sent_at').orderBy('threshold')
  for (const { threshold } of pending) {
    await db.transaction(async (trx) => {
      const alert = await trx
        .from('storage_alerts')
        .where({ threshold })
        .whereNull('sent_at')
        .forUpdate()
        .skipLocked()
        .first()
      if (!alert) return
      const text = alert.message
      const subject = text.split('\n')[0]
      if (process.env.MAIL_TRANSPORT === 'test') {
        await mkdir(join(root, 'mail'), { recursive: true })
        await writeFile(join(root, 'mail', 'storage-' + threshold), text, { mode: 0o600 })
      } else if (!(await sendWithResend({ to, subject, text }, fetch, alert.delivery_id)))
        throw Error('Échec envoi alerte stockage')
      await trx
        .from('storage_alerts')
        .where({ threshold })
        .update({ sent_at: trx.raw('now()') })
    })
  }
}
