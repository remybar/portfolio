import { createHash } from 'node:crypto'
import { updateCookies } from './cookies.mjs'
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
    duplex: 'half',
    headers,
    body,
  })
  updateCookies(cookies, response)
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
const png = await sharp({ create: { width: 12, height: 12, channels: 4, background: '#0000ff80' } })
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
const rotated = await sharp({
  create: { width: 4000, height: 2000, channels: 3, background: 'red' },
})
  .withMetadata({
    orientation: 6,
    exif: { IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '50/1 1/1 1/1' } },
  })
  .jpeg()
  .toBuffer()
assert.equal((await request(endpoint, rotated)).status, 201)
const multipage = await sharp(Buffer.alloc(24), {
  raw: { width: 2, height: 4, channels: 3, pageHeight: 2 },
})
  .tiff()
  .toBuffer()
const rejected = await request(endpoint, multipage)
assert.equal(rejected.status, 422)
assert.match((await rejected.json()).message, /Exportez chaque page séparément/)
for (const format of ['webp', 'tiff']) {
  const image = await sharp(png).toFormat(format).toBuffer()
  assert.equal((await request(endpoint, image)).status, 201)
}
const heic = await readFile('tests/sample.heic')
assert.equal((await request(endpoint, heic)).status, 201)
// Même flux HEVC, marque principale HEIF générique déjà déclarée compatible.
assert.equal(heic.toString('ascii', 16, 20), 'mif1')
heic.write('mif1', 8)
assert.equal((await request(endpoint, heic)).status, 201)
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
const accepted = await request(endpoint, exact)
assert.equal(accepted.status, 201)
const { id } = await accepted.json()
assert.match(id, /^[1-9]\d*$/)
console.log(id, createHash('sha256').update(exact).digest('hex'))
assert.equal((await request(endpoint, Buffer.alloc(limit + 1))).status, 413)

// Sans Content-Length, le comptage pendant la réception doit aussi refuser le dépassement.
async function* oversized() {
  yield exact
  yield Buffer.from([0])
}
assert.equal((await request(endpoint, oversized())).status, 413)
