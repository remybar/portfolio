import { args, BaseCommand } from '@adonisjs/core/ace'

export default class FileJob extends BaseCommand {
  static commandName = 'file:job'
  static options = { startApp: true }

  @args.string()
  declare action: string

  @args.string()
  declare fileId: string

  async run() {
    const { enqueueFile, retryFile } = await import('#services/file_queue')
    if (!/^[1-9]\d*$/.test(this.fileId)) throw new Error('Identifiant invalide')
    if (this.action === 'enqueue') return enqueueFile(this.fileId)
    if (this.action === 'retry') return retryFile(this.fileId)
    throw new Error('Action inconnue')
  }
}
