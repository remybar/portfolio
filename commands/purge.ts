import { BaseCommand } from '@adonisjs/core/ace'
export default class Purge extends BaseCommand {
  static commandName = 'gallery:purge'
  static options = { startApp: true }
  async run() {
    const { maintain } = await import('#services/lifecycle')
    this.logger.info('Dessins purgés : ' + (await maintain()))
  }
}
