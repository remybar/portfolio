import assert from 'node:assert/strict'
import test from 'node:test'
import { sendWithResend } from '../app/services/resend.ts'

const message = {
  to: 'owner@example.test',
  subject: 'Confirmer votre adresse',
  text: 'https://portfolio.example.test/compte/adresse#test',
}

test('Resend reçoit le lien intact et la clé uniquement dans l’en-tête', async () => {
  process.env.MAIL_FROM = 'portfolio@example.test'
  process.env.RESEND_API_KEY = 'test-key'
  let sent
  const ok = await sendWithResend(message, async (url, init) => {
    sent = { url, init }
    return Response.json({ id: 'test-id' })
  })
  assert.equal(ok, true)
  assert.equal(sent.url, 'https://api.resend.com/emails')
  assert.equal(sent.init.method, 'POST')
  assert.equal(sent.init.headers.Authorization, 'Bearer test-key')
  assert.equal(sent.init.redirect, 'error')
  assert.deepEqual(JSON.parse(sent.init.body), {
    ...message,
    from: process.env.MAIL_FROM,
    to: [message.to],
  })
})

test('Un refus, une réponse inattendue ou une panne ne confirment pas l’envoi', async () => {
  process.env.MAIL_FROM = 'portfolio@example.test'
  process.env.RESEND_API_KEY = 'test-key'
  for (const request of [
    async () => new Response('refus', { status: 403 }),
    async () => Response.json({}),
    async () => {
      throw new Error('timeout')
    },
  ]) {
    assert.equal(await sendWithResend(message, request), false)
  }
})

test('Pas de requête sans clé ou sans expéditeur', async () => {
  let calls = 0
  for (const [key, from] of [
    ['', 'portfolio@example.test'],
    ['test-key', ''],
  ]) {
    process.env.RESEND_API_KEY = key
    process.env.MAIL_FROM = from
    assert.equal(await sendWithResend(message, async () => calls++), false)
  }
  assert.equal(calls, 0)
})

test('Une relance de la même alerte conserve sa clé de livraison', async () => {
  process.env.MAIL_FROM = 'portfolio@example.test'
  process.env.RESEND_API_KEY = 'test-key'
  const headers = []
  for (let n = 0; n < 2; n++)
    await sendWithResend(
      message,
      async (_, init) => {
        headers.push(init.headers['Idempotency-Key'])
        return Response.json({ id: 'test-id' })
      },
      'delivery-1'
    )
  assert.deepEqual(headers, ['delivery-1', 'delivery-1'])
})
