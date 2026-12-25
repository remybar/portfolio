import { randomBytes, createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import hash from '@adonisjs/core/services/hash'
import limiter from '@adonisjs/limiter/services/main'
import nodemailer from 'nodemailer'
import env from '#start/env'
import { check, clean, root, type Tx } from '#services/gallery'
import { login } from '#validators/owner'
import Owner from '#models/owner'

const digest = (token: string) => createHash('sha256').update(token).digest('hex')
const attempts = limiter.use({ requests: 12, duration: '10 minutes' })
async function send(kind: string, email: string) {
  const token = randomBytes(32).toString('hex')
  const url = env.get('APP_URL').replace(/\/$/, '') + '/compte/' + kind + '#' + token
  const subject =
    kind === 'adresse' ? 'Confirmer votre adresse' : 'Réinitialiser votre mot de passe'
  const text = subject + ' sur portfolio (30 minutes)\n' + url
  const values = { digest: digest(token), email, expires_at: db.raw("now()+interval '30 minutes'") }
  await db
    .table('account_links')
    .insert({ kind, ...values })
    .onConflict('kind')
    .merge()
  if (process.env.MAIL_TRANSPORT === 'test') {
    await mkdir(join(root, 'mail'), { recursive: true })
    await writeFile(join(root, 'mail', kind), text, { mode: 0o600 })
  } else {
    check(process.env.SMTP_HOST && process.env.MAIL_FROM, 'Transport e-mail indisponible.', 503)
    const port = Number(process.env.SMTP_PORT || 587)
    const transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: true,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    })
    await transport.sendMail({ from: process.env.MAIL_FROM, to: email, subject, text })
  }
}
async function revoke(trx: Tx, password?: string) {
  await trx.from('remember_me_tokens').where('tokenable_id', 1).delete()
  const [owner] = await trx
    .from('owners')
    .where('id', 1)
    .update({ generation: trx.raw('generation+1'), ...(password ? { password } : {}) })
    .returning('generation')
  await trx.from('account_links').delete()
  return owner.generation
}
async function newPassword(value: unknown) {
  const password = String(value ?? '')
  check(password.length >= 15 && password.length <= 256, 'Choisissez entre 15 et 256 caractères.')
  return hash.make(password)
}
export default class AccountController {
  async form({ inertia, params, response }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    response.header('X-Robots-Tag', 'noindex')
    if (!['oubli', 'adresse', 'reset'].includes(params.kind)) return response.notFound()
    return inertia.render('account', { kind: params.kind })
  }
  async submit({ params, request, logger }: HttpContext) {
    await attempts.consume(request.ip())
    if (params.kind === 'oubli') {
      const email = clean(request.input('email', ''), 254).toLowerCase()
      const owner = await Owner.findBy('email', email)
      if (owner) void send('reset', email).catch(() => logger.error('Envoi du lien impossible'))
      return { message: 'Si cette adresse est connue, un lien sera envoyé.' }
    }
    check(['reset', 'adresse'].includes(params.kind))
    const password = params.kind === 'reset' ? await newPassword(request.input('password')) : null
    return db.transaction(async (trx) => {
      const link = await trx
        .from('account_links')
        .where('kind', params.kind)
        .where('digest', digest(String(request.input('token'))))
        .whereRaw('expires_at>now()')
        .forUpdate()
        .first()
      check(link, 'Lien expiré ou déjà utilisé.', 410)
      if (password) await revoke(trx, password)
      else {
        await trx.from('owners').where('id', 1).update({ email: link.email })
        await trx.from('account_links').delete()
      }
      return { message: 'Modification enregistrée.' }
    })
  }
  async manage({ params, request, session, auth }: HttpContext) {
    await attempts.consume('owner:' + request.ip())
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
