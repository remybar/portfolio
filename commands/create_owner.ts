import { BaseCommand } from '@adonisjs/core/ace'
import vine from '@vinejs/vine'

export default class CreateOwner extends BaseCommand {
  static commandName = 'owner:create'
  static description = 'Créer le propriétaire sans modifier un compte existant'
  static options = { startApp: true }

  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { default: hash } = await import('@adonisjs/core/services/hash')

    const validator = vine.create({
      email: vine.string().trim().toLowerCase().email().maxLength(254),
      password: vine.string().minLength(15).maxLength(256),
    })
    const [error, credentials] = await validator.tryValidate({
      email: process.env.OWNER_EMAIL,
      password: process.env.OWNER_PASSWORD,
    })
    if (error) {
      this.logger.error('Fournir OWNER_EMAIL et OWNER_PASSWORD (15 à 256 caractères).')
      this.exitCode = 1
      return
    }

    const { email, password } = credentials
    const result = await db.rawQuery(
      'INSERT INTO owners (id, email, password) VALUES (1, ?, ?) ON CONFLICT (id) DO NOTHING',
      [email, await hash.make(password)]
    )
    this.logger.info(result.rowCount ? 'Propriétaire créé.' : 'Compte existant conservé.')
  }
}
