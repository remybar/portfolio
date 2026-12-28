import sharp from 'sharp'
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

function browser(host) {
  const cookies = new Map()
  return async function visit(path, body, expected = 200, domain = host) {
    const file = Buffer.isBuffer(body)
    const headers = {
      host: domain,
      accept: 'application/json',
      cookie: Array.from(cookies, ([k, v]) => k + '=' + v).join('; '),
    }
    const data = file ? body : JSON.stringify(body)
    if (body)
      Object.assign(headers, {
        'content-type': file ? 'application/octet-stream' : 'application/json',
        'content-length': Buffer.byteLength(data),
        'x-xsrf-token': cookies.get('XSRF-TOKEN'),
      })
    const res = await new Promise((resolve, reject) =>
      request(process.argv[2] + path, { method: body ? 'POST' : 'GET', headers }, resolve)
        .on('error', reject)
        .end(data)
    )
    for (const cookie of res.headers['set-cookie'] || []) {
      const [name, value] = cookie.split(';')[0].split('=')
      if (domain === host) cookies.set(name, value)
    }
    let text = ''
    for await (const chunk of res) text += chunk
    if (expected === 'race') return res.statusCode
    assert.equal(
      res.statusCode,
      expected,
      domain + path + ' ' + res.statusCode + ' ' + text.slice(0, 120)
    )
    if (res.headers['content-type']?.includes('json')) return JSON.parse(text)
  }
}
const a = browser('127.0.0.1'),
  b = browser('second.test')
const password = 'mot-de-passe-test'
const first = {
  email: process.env.OWNER_EMAIL,
  password: process.env.OWNER_PASSWORD,
  remember: true,
}
const second = { email: 'second@example.test', password }
await a('/', undefined, 404, 'unknown.test')
await a('/login')
await b('/login')
const invitation = { token: process.env.INVITE_TOKEN, password }
await a('/compte/invitation', invitation, 410)
await b('/compte/invitation', invitation)
await b('/compte/invitation', invitation, 410)
await b('/login', first, 422)
await b('/login', second, 302)
await a('/login', first, 302)
await a('/gestion/catalogue', undefined, 404, 'second.test')
const file = await readFile('tests/sample.heic')
const path = '/gestion/dessins'
const one = await a(path, file, 201)
assert.equal((await b('/gestion/catalogue')).drawings.length, 0)
assert.equal((await b('/gestion/stockage')).originals, 0)
const two = await b(path, file, 201)
assert.notEqual(one.id, two.id)
await b('/gestion/images/' + one.id + '/original', undefined, 404)
await b('/gestion/actions/edit', { ids: [one.id, two.id], medium: 'paper' }, 409)
assert.equal((await b('/gestion/catalogue')).drawings[0].medium, 'digital')
const group = await a('/gestion/actions/create', { title: 'privé' })
await b('/gestion/actions/edit', { ids: [two.id], group_id: group.id }, 409)
console.log('Deux domaines, invitation, cookie, doublon, fichier, groupe et édition isolés')
const reserve = '/gestion/reservations'
const lot = () => ({ files: [{ key: randomUUID(), size: 800000 }] })
await a(reserve, { files: [...lot().files, ...lot().files] }, 507)
const lots = [lot(), lot()]
const accepted = await Promise.all([a(reserve, lots[0], 'race'), b(reserve, lots[1], 'race')])
assert.deepEqual(accepted.sort(), [200, 507])
assert((await a('/gestion/stockage')).available < 200000)
console.log('Lot entier refusé, une seule réservation simultanée acceptée')
for (const [i, client] of [a, b].entries())
  await client(reserve + '/liberer', { keys: [lots[i].files[0].key] })
for (let i = 0; i < 60; i++) {
  const statuses = await Promise.all([a('/gestion/catalogue'), b('/gestion/catalogue')])
  if (statuses.every((s) => s.drawings[0].state === 'available')) break
  await new Promise((resolve) => setTimeout(resolve, 300))
}
const space = await a('/gestion/stockage')
assert(space.previews > 0)
const padded = Buffer.alloc(space.available)
const png = await sharp({ create: { width: 24, height: 24, channels: 3, background: 'red' } })
  .png()
  .toBuffer()
png.copy(padded)
await a(path, padded, 201)
assert.equal((await b('/gestion/stockage')).available, 0)
await b(path, png, 507)
await b('/gestion/actions/edit', { ids: [two.id], medium: 'paper' })
console.log('Plafond atteint sans bloquer les métadonnées')
