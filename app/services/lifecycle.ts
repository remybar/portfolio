import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import { expired, root, serialize, type Tx } from '#services/gallery'

export async function discard(trx: Tx, file: string) {
  await trx.table('discarded_files').insert({ file_id: file }).onConflict('file_id').ignore()
  await trx.from('file_jobs').where('file_id', file).delete()
}
export async function purge(trx: Tx, ids?: string[], owner?: number) {
  const query = trx.from('drawings').whereNotNull('deleted_at')
  if (ids) query.where('owner_id', owner!).whereIn('id', ids)
  else query.whereRaw(expired)
  const removed = await query.delete().returning('source_id')
  for (const record of removed) await discard(trx, record.source_id)
  return removed.length
}
export async function cleanup() {
  const files = await db.from('discarded_files')
  for (const { file_id: id } of files) {
    await rm(join(root, 'originals', id), { force: true })
    await rm(join(root, 'previews', id), { force: true, recursive: true })
    await db.from('discarded_files').where('file_id', id).delete()
  }
}
export async function maintain() {
  const count = await db.transaction(async (trx) => {
    await serialize(trx)
    return purge(trx)
  })
  await cleanup()
  return count
}
export async function finishReplacement(trx: Tx, id: string, success: boolean) {
  const next = await trx
    .from('drawings')
    .where('source_id', id)
    .whereNotNull('replacement_for')
    .first()
  if (!next) return
  const current = await trx
    .from('drawings')
    .where('id', next.replacement_for)
    .forUpdate()
    .firstOrFail()
  await trx.from('drawings').where('id', next.id).delete()
  await trx
    .from('drawings')
    .where('id', current.id)
    .update(
      success
        ? {
            source_id: id,
            sha256: next.sha256,
            format: next.format,
            byte_size: next.byte_size,
            updated_at: trx.raw('now()'),
            replacement_error: false,
          }
        : { replacement_error: true }
    )
  await discard(trx, success ? current.source_id : id)
}
