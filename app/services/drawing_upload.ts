import { startUpload, consume, release } from '#services/storage'
import { ownerId } from '#services/portfolio'
import { check, identifier, metadata, serialize, covers, limit, Problem } from '#services/gallery'
import { createHash } from 'node:crypto'
import { mkdir, open, link, unlink, readdir, stat, type FileHandle } from 'node:fs/promises'
import type { IncomingMessage } from 'node:http'
import { join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import sharp from 'sharp'
import env from '#start/env'
import { enqueueFile } from '#services/file_queue'

const originals = join(env.get('PRIVATE_STORAGE'), 'originals')
const incoming = join(env.get('PRIVATE_STORAGE'), 'incoming')

const maxBytes = env.get('UPLOAD_MAX_BYTES', 100_000_000)
if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) throw new Error('UPLOAD_MAX_BYTES invalide')

export class UploadError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

function checkSize(bytes: number) {
  if (bytes > maxBytes)
    throw new UploadError(413, `Le fichier dépasse la limite de ${maxBytes} octets.`)
}

async function imageFormat(path: string) {
  const image = await sharp(path, { limitInputPixels: 100_000_000 })
    .metadata()
    .catch(() => {
      throw new UploadError(422, 'Image illisible ou supérieure à 100 millions de pixels.')
    })
  if ((image.pages ?? 1) > 1) {
    throw new UploadError(422, 'Image multipage ou animée. Exportez chaque page séparément.')
  }
  if (image.format === 'heif' && image.compression === 'hevc') return 'heif'
  if (['jpeg', 'png', 'webp', 'tiff'].includes(image.format)) return image.format
  throw new UploadError(422, 'Choisissez une image JPEG, PNG, WebP, HEIC/HEIF ou TIFF.')
}

async function receive(request: IncomingMessage, file: FileHandle) {
  const hash = createHash('sha256')
  let size = 0
  try {
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
      size += chunk.length
      checkSize(size)
      hash.update(chunk)
      await file.writeFile(chunk)
    }
    if (!size) throw new UploadError(422, 'Fichier vide.')
    await file.sync()
    return { sha256: hash.digest('hex'), byte_size: size }
  } finally {
    await file.close()
  }
}

async function syncDirectory(path: string) {
  const directory = await open(path, 'r')
  try {
    await directory.sync()
  } finally {
    await directory.close()
  }
}

export async function uploadDrawing(request: IncomingMessage) {
  const raw = request.headers['x-drawing']
  let fields: Record<string, unknown> = {}
  if (raw) {
    try {
      fields = JSON.parse(Buffer.from(String(raw), 'base64').toString('utf8'))
    } catch {
      throw new UploadError(422, 'Fiche invalide.')
    }
    check(fields && typeof fields === 'object')
  }
  const attributes = metadata(fields)
  const target = fields.replace ? identifier(fields.replace) : null
  const key = fields.key ? String(fields.key) : null
  if (key) check(/^[0-9a-f-]{36}$/i.test(key))
  if (fields.count !== undefined) check(Number(fields.count) <= limit, 'Lot trop grand.')
  checkSize(Number(request.headers['content-length']))
  await mkdir(incoming, { recursive: true })
  await mkdir(originals, { recursive: true })
  const {
    rows: [{ id }],
  } = await db.rawQuery("SELECT nextval('drawings_id_seq') AS id")
  const path = join(incoming, id)
  const ticket = await startUpload(key, Number(request.headers['content-length'] || maxBytes))
  let keepWitness = true
  try {
    const file = await open(path, 'wx', 0o600)
    keepWitness = false
    const data = await receive(request, file)
    const format = await imageFormat(path)
    const result = await db.transaction(async (trx) => {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(?::bigint)', [id])
      await serialize(trx)
      if (key) {
        const prior = await trx
          .from('drawings')
          .where('owner_id', ownerId())
          .where('request_id', key)
          .first()
        if (prior) {
          check(prior.sha256 === data.sha256, 'Envoi déjà utilisé.', 409)
          return { status: 'created', id: prior.id }
        }
      }
      await consume(trx, ticket, data.byte_size)
      if (target) {
        const drawing = await trx
          .from('drawings as d')
          .join('file_jobs as j', 'j.file_id', 'd.source_id')
          .where('d.owner_id', ownerId())
          .where('d.id', target)
          .whereNull('d.deleted_at')
          .whereNull('d.replacement_for')
          .where('j.state', 'available')
          .first()
        check(drawing && fields.confirmed === true, 'Remplacement indisponible.', 409)
        check(
          !(await trx.from('drawings').where('replacement_for', target).first()),
          'Remplacement en cours.',
          409
        )
      }
      if (attributes.group_id) {
        const group = await trx
          .from('collections')
          .where('owner_id', ownerId())
          .where('id', String(attributes.group_id))
          .first()
        check(group, 'Groupe introuvable.', 409)
        if (attributes.is_public && group.is_public)
          check(fields.confirmed === true, 'Publication à confirmer.', 409)
      } else if (attributes.is_public)
        check(fields.confirmed === true, 'Publication à confirmer.', 409)
      const inserted = await trx
        .table('drawings')
        .insert({
          id,
          ...data,
          format,
          source_id: id,
          owner_id: ownerId(),
          position: trx.raw('coalesce((select max(position) from drawings),0)+1'),
          request_id: key,
          ...(target ? { replacement_for: target } : attributes),
        })
        .onConflict(['owner_id', 'sha256'])
        .ignore()
        .returning('id')
      if (!inserted.length) {
        const existing = await trx
          .from('drawings')
          .where('owner_id', ownerId())
          .where('sha256', data.sha256)
          .firstOrFail()
        if (raw && existing.replacement_for)
          throw new Problem(409, 'Cette image est en cours de remplacement.')
        return {
          status: 'duplicate',
          id: existing.id,
          ...(raw ? { trashed: Boolean(existing.deleted_at) } : {}),
        }
      }
      if (!(await enqueueFile(id, trx))) throw new Error('Identifiant de travail déjà utilisé')
      if (attributes.group_id) await covers(trx)
      await syncDirectory(incoming)
      await link(path, join(originals, id))
      keepWitness = true
      await syncDirectory(originals)
      return { status: 'created', id }
    })
    keepWitness = false
    return result
  } finally {
    // Si l'issue du COMMIT est inconnue, laisser le worker arbitrer.
    if (!keepWitness) await unlink(path).catch(missingFile)
    await release([ticket])
  }
}

// Le lien dans incoming sert de témoin jusqu'au commit. Un arrêt brutal
// peut laisser les deux noms sur le même inode, avec ou sans fiche.
export async function recoverUploads() {
  await mkdir(incoming, { recursive: true })
  for (const id of await readdir(incoming)) {
    if (!/^[1-9]\d*$/.test(id)) continue
    const path = join(incoming, id)
    const pending = await stat(path, { bigint: true }).catch(missingFile)
    if (!pending || Date.now() - Number(pending.mtimeMs) < 3_600_000) continue
    await db.transaction(async (trx) => {
      await trx.rawQuery('SELECT pg_advisory_xact_lock(?::bigint)', [id])
      const original = join(originals, id)
      const saved = await stat(original, { bigint: true }).catch(missingFile)
      if (
        saved &&
        saved.ino === pending.ino &&
        saved.dev === pending.dev &&
        !(await trx.from('drawings').where('source_id', id).first())
      ) {
        await unlink(original)
      }
      await unlink(path).catch(missingFile)
    })
  }
}

function missingFile(error: NodeJS.ErrnoException) {
  if (error.code !== 'ENOENT') throw error
}
