import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const url = process.argv[2]
const cookies = new Map()
async function request(path, body, type = 'application/octet-stream') {
  const headers = { cookie: Array.from(cookies, ([key, value]) => `${key}=${value}`).join('; ') }
  if (body) {
    headers['content-type'] = type
    headers['x-xsrf-token'] = cookies.get('XSRF-TOKEN')
  }
  const response = await fetch(url + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'manual',
    headers,
    body,
  })
  for (const cookie of response.headers.getSetCookie()) {
    const [name, value] = cookie.split(';')[0].split('=')
    cookies.set(name, value)
  }
  return response
}

await request('/login')
const endpoint = '/gestion/dessins'
const guest = await request(endpoint, Buffer.from('guest'))
assert.equal(guest.headers.get('location'), '/login')
const login = await request(
  '/login',
  new URLSearchParams({
    email: process.env.OWNER_EMAIL,
    password: process.env.OWNER_PASSWORD,
  }),
  'application/x-www-form-urlencoded'
)
assert.equal(login.headers.get('location'), '/gestion')
const forbidden = await fetch(url + endpoint, {
  method: 'POST',
  redirect: 'manual',
  headers: {
    accept: 'application/json',
    cookie: `adonis-session=${cookies.get('adonis-session')}`,
  },
  body: Buffer.from('csrf'),
})
assert.equal(forbidden.status, 302)
const png = await sharp({ create: { width: 12, height: 12, channels: 3, background: 'blue' } })
  .png()
  .toBuffer()
if (process.argv[3] === 'failure') {
  const other = await sharp(png).grayscale().png().toBuffer()
  assert.equal((await request(endpoint, other)).status, 503)
  process.exit(0)
}
const upload = await request(endpoint, png)
assert.equal(upload.status, 201)
assert.deepEqual(await upload.json(), { status: 'created', id: '1' })
const duplicate = await request(endpoint, png)
assert.equal(duplicate.status, 200)
assert.deepEqual(await duplicate.json(), { status: 'duplicate', id: '1' })
const modified = await sharp(png).negate().png().toBuffer()
const results = await Promise.all([request(endpoint, modified), request(endpoint, modified)])
assert.deepEqual(results.map((r) => r.status).sort(), [200, 201])
assert.equal((await results[0].json()).id, (await results[1].json()).id)
assert.equal((await request(endpoint, Buffer.from('%PDF-1.4'), 'image/jpeg')).status, 422)
for (const format of ['jpeg', 'webp', 'tiff']) {
  const image = await sharp(png).toFormat(format).toBuffer()
  assert.equal((await request(endpoint, image)).status, 201)
}
assert.equal((await request(endpoint, await readFile('tests/sample.heic'))).status, 201)
for (const format of ['gif', 'avif']) {
  const image = await sharp(png).toFormat(format).toBuffer()
  assert.equal((await request(endpoint, image)).status, 422)
}
const pixels = await sharp({
  create: { width: 10001, height: 10000, channels: 3, background: 'blue' },
})
  .png({ compressionLevel: 9 })
  .toBuffer()
assert.equal((await request(endpoint, pixels)).status, 422)
const limit = Number(process.env.UPLOAD_MAX_BYTES)
const exact = Buffer.alloc(limit)
png.copy(exact)
assert.equal((await request(endpoint, exact)).status, 201)
assert.equal((await request(endpoint, Buffer.alloc(limit + 1))).status, 413)
