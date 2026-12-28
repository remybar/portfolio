import { randomBytes, createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import db from '@adonisjs/lucid/services/db'
import { sendWithResend } from '#services/resend'
import { ownerId, currentPortfolio } from '#services/portfolio'
import { check, root } from '#services/gallery'
export const digest = (token: string) => createHash('sha256').update(token).digest('hex')

export async function send(kind: string, email: string) {
  const token = randomBytes(32).toString('hex')
  const url = currentPortfolio().origin + '/compte/' + kind + '#' + token
  const subject =
    kind === 'invitation'
      ? 'Créer votre mot de passe'
      : kind === 'adresse'
        ? 'Confirmer votre adresse'
        : 'Réinitialiser votre mot de passe'
  const text = subject + ' sur portfolio (30 minutes)\n' + url
  const values = { digest: digest(token), email, expires_at: db.raw("now()+interval '30 minutes'") }
  await db
    .table('account_links')
    .insert({ owner_id: ownerId(), kind, ...values })
    .onConflict(['owner_id', 'kind'])
    .merge()
  if (process.env.MAIL_TRANSPORT === 'test') {
    await mkdir(join(root, 'mail'), { recursive: true })
    await writeFile(join(root, 'mail', ownerId() === 1 ? kind : ownerId() + '-' + kind), text, {
      mode: 0o600,
    })
  } else {
    const sent = await sendWithResend({ to: email, subject, text })
    check(sent, 'Envoi du lien impossible. Réessayez plus tard.', 503)
  }
}
