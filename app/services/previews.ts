import { randomUUID } from 'node:crypto'
import { readdir, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import env from '#start/env'
const storage = env.get('PRIVATE_STORAGE')
const timeout = Number(process.env.IMAGE_TIMEOUT_SECONDS || 120)
if (!Number.isInteger(timeout) || timeout < 1 || timeout > 3600) throw Error('Délai image invalide')
export async function listPreviewDirectories(fileId: string) {
  const root = join(storage, 'previews', fileId)
  const entries = await readdir(root).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return []
    throw error
  })
  return entries.map((entry) => join(root, entry))
}

type Preview = {
  width: number
  height: number
  preview_bytes: number
  byte_size: number
  preview_key: string
}
export async function generatePreviews(fileId: string) {
  const key = randomUUID()
  const script = fileURLToPath(
    new URL(
      import.meta.url.endsWith('.ts') ? '../../bin/convert.ts' : '../../bin/convert.js',
      import.meta.url
    )
  )
  try {
    return await new Promise<Preview>((resolve, reject) => {
      // Le décodeur HEIF et Sharp doivent disparaître ensemble à expiration.
      const child = spawn(process.execPath, [script, storage, fileId, key], {
        detached: true,
        env: { PATH: process.env.PATH },
        stdio: ['ignore', 'pipe', 'inherit'],
      })
      let output = ''
      child.stdout.on('data', (chunk) => {
        output += chunk
      })
      const timer = setTimeout(() => {
        if (child.pid)
          try {
            process.kill(-child.pid, 'SIGKILL')
          } catch {
            child.kill('SIGKILL')
          }
      }, timeout * 1000)
      child.on('error', reject)
      child.on('close', (code) => {
        clearTimeout(timer)
        if (code !== 0) return reject(Error('Conversion interrompue'))
        try {
          resolve(JSON.parse(output))
        } catch (error) {
          reject(error)
        }
      })
    })
  } catch (error) {
    await rm(join(storage, 'previews', fileId, key), { recursive: true, force: true })
    throw error
  }
}
