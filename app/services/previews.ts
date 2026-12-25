import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rm, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import sharp from 'sharp'
import env from '#start/env'

const storage = env.get('PRIVATE_STORAGE')
const options = { limitInputPixels: 100_000_000 }

export async function listPreviewDirectories(fileId: string) {
  const root = join(storage, 'previews', fileId)
  const entries = await readdir(root).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  return entries.map((entry) => join(root, entry))
}

export async function generatePreviews(fileId: string) {
  const key = randomUUID()
  const directory = join(storage, 'previews', fileId, key)
  await mkdir(directory, { recursive: true })
  try {
    const path = join(storage, 'originals', fileId)
    const original = await readFile(path)
    const metadata = await sharp(original, options).metadata()
    if ((metadata.pages ?? 1) > 1) throw new Error('Exportez chaque page séparément.')

    // Sharp précompilé lit les en-têtes HEVC mais ne décode pas les pixels.
    const decoded = join(directory, 'decoded.png')
    const heif = metadata.format === 'heif'
    if (heif) await promisify(execFile)('heif-convert', ['--quiet', path, decoded])
    let width = 0
    let height = 0
    for (const size of [200, 600, 1920, 3840]) {
      const info = await sharp(heif ? decoded : original, options)
        .autoOrient()
        .resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .webp()
        .toFile(join(directory, size + '.webp'))
      width = info.width
      height = info.height
    }
    if (heif) await unlink(decoded)
    return { width, height, byte_size: original.length, preview_key: key }
  } catch (error) {
    await rm(directory, { recursive: true, force: true })
    throw error
  }
}
