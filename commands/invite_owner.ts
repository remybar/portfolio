import { BaseCommand } from '@adonisjs/core/ace'
import { randomBytes } from 'node:crypto'
import { installation } from '#validators/owner'

export default class InviteOwner extends BaseCommand {
  static commandName = 'owner:invite'
  static options = { startApp: true }
  async run() {
    const { default: db } = await import('@adonisjs/lucid/services/db')
    const { default: hash } = await import('@adonisjs/core/services/hash')
    const { portfolio, primary } = await import('#services/portfolio')
    const { send } = await import('#services/account_links')
    const domain = process.env.OWNER_DOMAIN?.trim().toLowerCase()
    if (
      !domain ||
      domain === primary.hostname ||
      domain.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)
    )
      throw Error('Domaine invalide ou réservé.')
    const { email, password } = await installation.validate({
      email: process.env.OWNER_EMAIL,
      password: randomBytes(48).toString('hex'),
    })
    await db
      .table('owners')
      .insert({
        id: db.raw("nextval('portfolio_ids')"),
        domain,
        email,
        invited: true,
        password: await hash.make(password),
      })
      .onConflict('domain')
      .ignore()
    const owner = await db.from('owners').where({ domain, email, invited: true }).first()
    if (!owner) throw Error('Domaine déjà attribué.')
    await portfolio.run({ id: owner.id, origin: 'https://' + domain }, () =>
      send('invitation', email)
    )
    this.logger.info('Invitation envoyée pour 30 minutes.')
  }
}
