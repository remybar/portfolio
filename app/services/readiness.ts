import { access, constants, stat } from 'node:fs/promises'
import env from '#start/env'
import db from '@adonisjs/lucid/services/db'
import logger from '@adonisjs/core/services/logger'

export async function checkStorage() {
  const directory = env.get('PRIVATE_STORAGE')
  const info = await stat(directory)
  if (!info.isDirectory()) throw new Error('Dossier privé invalide')
  await access(directory, constants.R_OK | constants.W_OK | constants.X_OK)
}

export async function readiness() {
  const [storage, database] = await Promise.allSettled([
    checkStorage(),
    db.rawQuery(
      `SELECT EXISTS (
      SELECT 1 FROM worker_status WHERE last_seen_at > now() - ?::integer * interval '1 second'
    ) AS ready`,
      [env.get('WORKER_TIMEOUT_SECONDS')]
    ),
  ])
  for (const result of [storage, database]) {
    if (result.status === 'rejected') logger.error(result.reason)
  }
  return {
    web: storage.status === 'fulfilled' && database.status === 'fulfilled',
    worker: database.status === 'fulfilled' && database.value.rows[0].ready === true,
  }
}
