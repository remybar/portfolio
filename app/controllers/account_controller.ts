import { ownerId } from '#services/portfolio'
import { send, digest } from '#services/account_links'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import limiter from '@adonisjs/limiter/services/main'

import { check, clean, type Tx } from '#services/gallery'
import { login } from '#validators/owner'
import Owner from '#models/owner'

const attempts = limiter.use({ requests: 12, duration: '10 minutes' })
async function revoke(trx: Tx, password?: string) {
  await trx.from('remember_me_tokens').where('tokenable_id', ownerId()).delete()
  const [owner] = await trx
    .from('owners')
    .where('id', ownerId())
    .update({
      generation: trx.raw('generation+1'),
      ...(password ? { password, invited: false } : {}),
    })
    .returning('generation')
  await trx.from('account_links').where('owner_id', ownerId()).delete()
  return owner.generation
}
async function newPassword(value: unknown) {
  const password = String(value ?? '')
  check(password.length >= 10 && password.length <= 256, 'Choisissez entre 10 et 256 caractères.')
  return hash.make(password)
}
export default class AccountController {
  async form({ inertia, params, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    response.header('X-Robots-Tag', 'noindex')
    if (!['oubli', 'adresse', 'reset', 'invitation'].includes(params.kind))
      return response.notFound()
    return inertia.render('account', { kind: params.kind })
  }
  async submit({ params, request, logger }: HttpContext) {
    await attempts.consume(ownerId() + ':' + request.ip())
    if (params.kind === 'oubli') {
      const email = clean(request.input('email', ''), 254).toLowerCase()
      const owner = await Owner.query().where('id', ownerId()).where('email', email).first()
      if (owner) void send('reset', email).catch(() => logger.error('Envoi du lien impossible'))
      return { message: 'Si cette adresse est connue, un lien sera envoyé.' }
    }
    check(['reset', 'adresse', 'invitation'].includes(params.kind))
    const password = params.kind !== 'adresse' ? await newPassword(request.input('password')) : null
    return db.transaction(async (trx) => {
      const link = await trx
        .from('account_links')
        .where('owner_id', ownerId())
        .where('kind', params.kind)
        .where('digest', digest(String(request.input('token'))))
        .whereRaw('expires_at>now()')
        .forUpdate()
        .first()
      check(link, 'Lien expiré ou déjà utilisé.', 410)
      if (password) await revoke(trx, password)
      else {
        await trx.from('owners').where('id', ownerId()).update({ email: link.email })
        await trx.from('account_links').where('owner_id', ownerId()).delete()
      }
      return { message: 'Modification enregistrée.' }
    })
  }
  async manage({ params, request, session, auth }: HttpContext) {
    await attempts.consume('owner:' + ownerId() + ':' + request.ip())
    if (params.kind === 'logout') {
      await db.transaction((trx) => revoke(trx))
      await auth.use('web').logout()
      session.clear()
      return { message: 'Toutes les sessions sont fermées.' }
    }
    const owner = auth.getUserOrFail()
    const current = request.input('current')
    check(
      typeof current === 'string' && (await hash.verify(owner.password, current)),
      'Mot de passe incorrect.',
      403
    )
    if (params.kind === 'email') {
      const data = await login.validate({ email: request.input('email'), password: current })
      await send('adresse', data.email)
      return { message: 'Confirmez votre nouvelle adresse dans les 30 minutes.' }
    }
    check(params.kind === 'password')
    const password = await newPassword(request.input('password'))
    const remembered = Boolean(request.cookie('remember_web') || session.get('remembered'))
    const generation = await db.transaction((trx) => revoke(trx, password))
    await auth.use('web').login(owner, remembered)
    session.put('generation', generation)
    return { message: 'Mot de passe modifié. Les autres appareils sont déconnectés.' }
  }
}
