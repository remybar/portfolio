import { finishReplacement } from '#services/lifecycle'
import { rm } from 'node:fs/promises'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import logger from '@adonisjs/core/services/logger'
import { generatePreviews, listPreviewDirectories } from '#services/previews'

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
    .update({ state: 'pending', attempts: 0, retry_at: null, claimed_at: null })
}

export async function runNextFile() {
  return db.transaction(async (lock) => {
    const { rows } = await lock.rawQuery('select pg_try_advisory_xact_lock(-76544) as acquired')
    if (!rows[0].acquired) return false
    return processOne()
  })
}
async function processOne() {
  // La réservation est visible avant le traitement. Après un arrêt brutal,
  // PostgreSQL libère le verrou et la réservation redevient éligible.
  const { rows } = await db.rawQuery(
    `
    WITH candidate AS (
      SELECT f.file_id, d.owner_id, f.attempts = ? OR (f.attempts>0 AND d.replacement_for is not null) AS exhausted
      FROM file_jobs f LEFT JOIN drawings d ON d.source_id=f.file_id
      WHERE (f.state = 'pending' OR (f.state = 'processing' AND f.claimed_at < now() - interval '5 seconds'))
        AND (f.retry_at IS NULL OR f.retry_at <= now()) AND d.deleted_at IS NULL
      ORDER BY (d.owner_id <= coalesce((SELECT last_owner FROM worker_status WHERE id=1),0)),
        d.owner_id, f.file_id LIMIT 1 FOR UPDATE OF f SKIP LOCKED
    )
    UPDATE file_jobs j SET
      state = 'processing',
      attempts = least(attempts + 1, ?), claimed_at = now()
    FROM candidate c WHERE j.file_id = c.file_id
    RETURNING j.file_id, j.claimed_at::text AS token, c.exhausted,c.owner_id, j.attempts
  `,
    [maxAttempts, maxAttempts]
  )
  const job = rows[0]
  if (!job) return false
  await db.from('worker_status').where('id', 1).update({ last_owner: job.owner_id })

  await db.transaction(async (trx) => {
    const reservation = () =>
      trx
        .from('file_jobs')
        .where('file_id', job.file_id)
        .where('state', 'processing')
        .where('claimed_at', job.token)

    let previews
    try {
      // Ne supprimer que les répertoires vus avant de revérifier la réservation.
      const abandoned = await listPreviewDirectories(job.file_id)
      if (!(await reservation().forUpdate().first())) return
      for (const directory of abandoned) {
        await rm(directory, { recursive: true, force: true })
      }
      if (job.exhausted) throw new Error('Dernière tentative interrompue')
      previews = await generatePreviews(job.file_id)
    } catch (error) {
      logger.warn(
        { err: error, fileId: job.file_id, attempt: job.attempts },
        'Génération des aperçus impossible'
      )
      await reservation().update({
        retry_at: trx.raw("clock_timestamp()+interval '2 seconds' * attempts"),
        state: job.attempts === maxAttempts ? 'failed' : 'pending',
      })
      await finishReplacement(trx, job.file_id, false)
      return
    }
    await reservation().update({ state: 'available', ...previews })
    await finishReplacement(trx, job.file_id, true)
  })
  return true
}
