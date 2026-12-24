import { createReadStream } from 'node:fs'
import { join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import logger from '@adonisjs/core/services/logger'
import env from '#start/env'

const maxAttempts = 3

export async function enqueueFile(
  fileId: string,
  client: TransactionClientContract | typeof db = db
) {
  const result = await client.rawQuery(
    'INSERT INTO file_jobs (file_id) VALUES (?) ON CONFLICT DO NOTHING',
    [fileId]
  )
  return result.rowCount === 1
}

export async function retryFile(fileId: string) {
  await db
    .from('file_jobs')
    .where('file_id', fileId)
    .where('state', 'failed')
    .update({ state: 'pending', attempts: 0, claimed_at: null })
}

// P02 vérifie la lecture complète. P05 préparera ici les dérivés privés.
async function processFile(fileId: string) {
  const stream = createReadStream(join(env.get('PRIVATE_STORAGE'), 'originals', fileId))
  let bytes = 0
  for await (const chunk of stream) bytes += chunk.length
  if (!bytes) throw new Error('Original vide')
  return bytes
}

export async function runNextFile() {
  // La réservation est visible avant le traitement. Après un arrêt brutal,
  // PostgreSQL libère le verrou et la réservation redevient éligible.
  const { rows } = await db.rawQuery(
    `
    WITH candidate AS (
      SELECT file_id FROM file_jobs
      WHERE state = 'pending'
         OR (state = 'processing' AND claimed_at < now() - interval '5 seconds')
      ORDER BY file_id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE file_jobs j SET
      state = CASE WHEN attempts = ? THEN 'failed' ELSE 'processing' END,
      attempts = least(attempts + 1, ?), claimed_at = now()
    FROM candidate c WHERE j.file_id = c.file_id
    RETURNING j.file_id, j.claimed_at::text AS token, j.state, j.attempts
  `,
    [maxAttempts, maxAttempts]
  )
  const job = rows[0]
  if (!job) return false
  if (job.state === 'failed') return true

  await db.transaction(async (trx) => {
    const current = await trx
      .from('file_jobs')
      .where('file_id', job.file_id)
      .where('state', 'processing')
      .where('claimed_at', job.token)
      .forUpdate()
      .first()
    if (!current) return

    let bytes
    try {
      bytes = await processFile(job.file_id)
    } catch (error) {
      logger.warn({ err: error, fileId: job.file_id, attempt: job.attempts }, 'Lecture impossible')
      await trx
        .from('file_jobs')
        .where('file_id', job.file_id)
        .update({ state: job.attempts === maxAttempts ? 'failed' : 'pending' })
      return
    }
    await trx
      .from('file_jobs')
      .where('file_id', job.file_id)
      .update({ state: 'available', byte_size: bytes })
  })
  return true
}
