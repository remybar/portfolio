import { BaseCommand } from '@adonisjs/core/ace'
import { writeFile } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'

export default class Worker extends BaseCommand {
  static commandName = 'worker'
  static options = { startApp: true }

  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { checkStorage } = await import('#services/readiness')

    async function heartbeat() {
      await checkStorage()
      await db.rawQuery(`INSERT INTO worker_status (id, last_seen_at) VALUES (1, now())
        ON CONFLICT (id) DO UPDATE SET last_seen_at = now()`)
      await writeFile('/tmp/ready', '')
    }

    const { default: env } = await import('#start/env')
    const { runNextFile } = await import('#services/file_queue')
    const { maintain, cleanup } = await import('#services/lifecycle')
    const { recoverUploads } = await import('#services/drawing_upload')
    const concurrency = env.get('WORKER_CONCURRENCY')
    if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8) {
      throw new Error('WORKER_CONCURRENCY doit être un entier de 1 à 8')
    }

    const stop = new AbortController()
    this.app.terminating(() => stop.abort())

    async function loop(task: () => Promise<boolean | void>, delay: number) {
      while (!stop.signal.aborted) {
        if (await task()) continue
        try {
          await setTimeout(delay, undefined, { signal: stop.signal })
        } catch (error) {
          if (!stop.signal.aborted) throw error
        }
      }
    }

    try {
      await Promise.all([
        loop(heartbeat, 5000),
        loop(async () => {
          try {
            await recoverUploads()
            await maintain()
          } catch (error) {
            this.logger.error(String(error))
          }
        }, 60_000),
        ...Array.from({ length: concurrency }, () =>
          loop(async () => {
            const worked = await runNextFile()
            if (worked) await cleanup()
            return worked
          }, 500)
        ),
      ])
    } finally {
      stop.abort()
    }
  }
}
