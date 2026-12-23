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

    await heartbeat()
    this.logger.info('Worker prêt')
    const stop = new AbortController()
    this.app.terminating(() => stop.abort())
    while (!stop.signal.aborted) {
      try {
        await setTimeout(5000, undefined, { signal: stop.signal })
      } catch (error) {
        if (stop.signal.aborted) return
        throw error
      }
      await heartbeat()
    }
  }
}
