import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import sharp from 'sharp'
import { chromium } from 'playwright-core'
import { updateCookies } from './cookies.mjs'
import { results, empty, defaults } from '../inertia/lib/gallery.ts'

const url = process.argv[2]
assert.match(process.env.COMPOSE_PROJECT_NAME, /^portfolio-test-[a-f0-9]{12}$/)
const compose = (...args) =>
  execFileSync('docker', ['compose', '--env-file', '.env.example', ...args], {
    encoding: 'utf8',
  }).trim()
const sql = (query) => compose('exec', '-T', 'postgres', 'psql', '-U', 'portfolio', '-Atc', query)
const email = process.env.OWNER_EMAIL,
  password = process.env.OWNER_PASSWORD
function session() {
  const jar = new Map()
  return async function call(path, body, file, status = 200) {
    const headers = {
      cookie: Array.from(jar, ([k, v]) => k + '=' + v).join('; '),
      accept: 'application/json',
    }
    if (body) {
      headers['x-xsrf-token'] = jar.get('XSRF-TOKEN')
      headers['content-type'] = file ? 'application/octet-stream' : 'application/json'
      if (file) headers['x-drawing'] = Buffer.from(JSON.stringify(body)).toString('base64')
    }
    const r = await fetch(url + path, {
      headers,
      method: body ? 'POST' : 'GET',
      body: file || JSON.stringify(body),
      redirect: 'manual',
    })
    updateCookies(jar, r)
    if (r.status !== status)
      assert.fail(
        path + ' ' + r.status + ' expected ' + status + ' ' + (await r.text()).slice(0, 250)
      )
    if (r.headers.get('content-type')?.includes('json')) return r.json()
    return r
  }
}
const call = session()
async function login(client, pass = password) {
  await client('/login')
  await client('/login', { email, password: pass, remember: true }, null, 302)
  await client('/gestion')
}
await login(call)
const action = (name, data, status) => call('/gestion/actions/' + name, data, null, status)
const catalogue = () => call('/gestion/catalogue')
const png = (n) =>
  sharp({ create: { width: 36 + n, height: 56, channels: 3, background: { r: n, g: 30, b: 120 } } })
    .png()
    .toBuffer()
const upload = (data, file, status = 201) => call('/gestion/dessins', data, file, status)
async function until(fn) {
  for (let n = 0; n < 100; n++) {
    const data = await catalogue()
    if (fn(data)) return data
    await wait(250)
  }
  assert.fail('Délai dépassé')
}
const groupData = { key: randomUUID(), title: 'Voyage au Japon', tags: ['Manga'], is_public: true }
const group = (await action('create', groupData)).id
assert.equal((await action('create', groupData)).id, group)
const ids = []
for (let n = 1; n <= 15; n++) {
  const fields = {
    title: n === 1 ? 'Croquis secret' : 'Planche ' + n,
    drawn_on: n === 1 ? '2026-03-03' : '2026-04-16',
    medium: n === 15 ? 'digital' : 'paper',
    tags: [n <= 3 ? 'Dragon' : 'Paysage'],
    key: randomUUID(),
    group_id: group,
    is_public: n >= 4,
    confirmed: true,
  }
  const file = await png(n)
  const { id } = await upload(fields, file)
  ids.push(id)
  if (n === 8) assert.equal((await upload(fields, file)).id, id)
}
let lib = await until(
  (l) => l.drawings.length === 15 && l.drawings.every((d) => d.state === 'available')
)
assert.equal(lib.groups[0].cover, ids[0])
assert.deepEqual(
  lib.drawings.map((d) => d.rank),
  Array.from({ length: 15 }, (_, i) => i + 1)
)
assert.equal(lib.drawings[14].medium, 'digital')
assert.equal(results(lib, { ...empty, q: 'japon' }, defaults, '', false)[0].members.length, 15)
assert.equal(results(lib, { ...empty, tags: ['dragon', 'paysage'] }, defaults, '', false).length, 0)
assert.equal(
  results(lib, { ...empty, tags: ['manga', 'dragon'] }, defaults, '', false)[0].members.length,
  3
)
assert.equal(
  results(lib, { ...empty, q: 'dragón' }, { ...defaults, grouped: false }, '', false).length,
  3
)
console.log('R04 R07 R08 ordre, idempotence, exceptions et filtres')
const version = (await fetch(url, { headers: { 'x-inertia': 'true' } })).headers.get(
  'x-inertia-version'
)
async function publicData() {
  const r = await fetch(url, { headers: { 'x-inertia': 'true', 'x-inertia-version': version } })
  return (await r.json()).props.initial
}
await action('settings', { theme: 'inconnu' }, 422)
await action('settings', { theme: 'yoru' })
const pub = await publicData()
assert.equal(pub.settings.theme, 'yoru')
assert.equal(pub.drawings.length, 12)
assert.equal(pub.groups[0].cover, ids[3])
assert(!JSON.stringify(pub).includes('secret'))
for (const field of [
  'favorite',
  'created_at',
  'updated_at',
  'pinned',
  'state',
  'sha256',
  'byte_size',
  'format',
])
  assert(!(field in pub.drawings[0]))
const item = pub.drawings[0]
const img = '/images/' + item.id + '/600/' + item.preview_key
const guest = (path) => fetch(url + path, { redirect: 'manual' })
assert.equal((await guest(img)).status, 200)
assert.match((await guest(img)).headers.get('x-robots-tag'), /noindex/)
assert.equal((await guest(img.replace('/600/', '/3840/'))).status, 404)
assert.equal((await guest('/dessins/' + item.id + '/ancien')).status, 302)
await action('settings', { indexing: true })
assert((await (await guest('/sitemap.xml')).text()).includes('/planche-4'))
await action('group', { id: group, is_public: false })
assert.equal((await guest(img)).status, 404)
assert.equal((await guest('/dessins/' + item.id + '/ancien')).status, 404)
assert.equal((await publicData()).drawings.length, 0)
const restore = { id: group, is_public: true }
const challenge = await action('group', restore, 409)
assert.equal(challenge.details.length, 12)
await action('group', { ...restore, publication: challenge.details })
console.log('R01 R03 contrôle des anciennes URL, couverture de repli, sitemap')
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url)
  await page.locator('.tile').first().waitFor()
  await page.getByRole('button', { name: 'Grille', exact: true }).click()
  await page.reload()
  await page.locator('.works.grid').waitFor()
  await page.locator('.work').first().click()
  await page.locator('.work').nth(2).click()
  await page.locator('.picture').click()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await page.locator('.detail').waitFor()
  assert.equal(await page.locator('.detail h2').innerText(), 'Planche 7')
  await page.getByRole('button', { name: 'Fermer', exact: true }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.goto(url + '/login')
  const eye = page.getByRole('button', { name: 'Afficher le mot de passe' })
  await eye.waitFor({ timeout: 3000 })
  await eye.click()
  assert.equal(await page.locator('[name=password]').getAttribute('type'), 'text')
  await page.getByRole('button', { name: 'Masquer le mot de passe' }).click()
  assert.equal(await page.locator('[name=password]').getAttribute('type'), 'password')
  await page.locator('[name=email]').fill(email)
  await page.locator('[name=password]').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('button', { name: 'Sélectionner les dessins du groupe' }).first().click()
  await page.getByText('15 sélectionnés').first().waitFor()
  await page.getByRole('button', { name: 'Voir la sélection' }).click()
  await page.getByRole('button', { name: 'Modifier la sélection' }).click()
  await page.locator('dialog select[name=medium]').selectOption('paper')
  await page.getByRole('button', { name: 'Appliquer aux 15 dessins' }).click()
  await page.locator('.selection').waitFor({ state: 'hidden' })
  assert((await catalogue()).drawings.every((d) => d.medium === 'paper'))
  await action('edit', { ids: [ids[14]], medium: 'digital' })
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  await page
    .locator('input[multiple]')
    .setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: await png(44) })
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await page.getByText(/1 enregistré/).waitFor()
  // Après huit confirmations, le neuvième envoi est validé mais sa réponse est perdue.
  let sent = 0
  await page.route('**/gestion/dessins', async (route) => {
    sent++
    if (sent === 9) {
      await route.fetch()
      await route.abort('internetdisconnected')
    } else await route.continue()
  })
  await page.getByRole('button', { name: 'Ajouter', exact: true }).click()
  const lot = await Promise.all(
    Array.from({ length: 15 }, async (_, i) => ({
      name: 'lot' + i + '.png',
      mimeType: 'image/png',
      buffer: await png(50 + i),
    }))
  )
  await page.locator('input[multiple]').setInputFiles(lot)
  await page.getByLabel('Destination').selectOption('new')
  await page.locator('fieldset input[maxlength="200"]').fill('Reprise')
  await page.locator('dialog select[aria-label=Support]').selectOption('paper')
  await page.locator('dialog .strip button').last().click()
  await page.locator('dialog select[aria-label=Support]').selectOption('digital')
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click()
  await page.getByText('Transfert 8 / 15', { exact: false }).waitFor({ timeout: 20000 })
  await page.getByRole('button', { name: 'Reprendre', exact: true }).waitFor()
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.getByText(/15 enregistré/).waitFor({ timeout: 20000 })
  const after = await catalogue()
  const batchGroups = after.groups.filter((g) => g.title === 'Reprise')
  assert.equal(batchGroups.length, 1)
  const batch = after.drawings.filter((d) => d.group_id === batchGroups[0].id)
  assert.equal(batch.length, 15)
  assert.equal(batch.at(-1).medium, 'digital')
  assert(batch.slice(0, 14).every((d) => d.medium === 'paper'))
  assert.equal(sent, 16)
  await action('deleteGroup', { id: batchGroups[0].id, ids: batch.map((d) => d.id) })
  await action('purge', { ids: batch.map((d) => d.id), confirmed: true })
  console.log('R04 réponse perdue après huit confirmations, reprise navigateur')
  assert.deepEqual(errors, [])
  console.log('R02 R09 Chrome tablette et téléphone, navigation et import')
} finally {
  await browser.close()
}
await action('reorder', { id: group, ids: [...ids].reverse() })
lib = await catalogue()
assert.equal(lib.groups[0].cover, ids[0])
assert.equal(lib.drawings[0].rank, 15)
await action('tag', { from: 'dragon', to: 'paysage' })
await action('edit', { ids: ids.slice(0, 2), addTags: ['Étude'] })
await action('trash', { ids: [ids[0]] })
await action('restore', { ids: [ids[0]] })
lib = await catalogue()
assert.equal(lib.drawings[0].rank, 15)
assert.equal(lib.groups[0].cover, ids[14])
assert.deepEqual(lib.drawings[0].tags, ['paysage', 'étude'])
assert.equal(lib.drawings[0].is_public, false)
compose('stop', 'worker')
const bad = await upload({ replace: item.id, confirmed: true }, await png(33))
await action('trash', { ids: [item.id] }, 409)
await upload({ replace: item.id, confirmed: true }, await png(34), 409)
compose('exec', '-T', 'web', 'truncate', '-s', '1', '/data/private/originals/' + bad.id)
compose('start', 'worker')
await until((l) => l.drawings.some((d) => d.id === item.id && !d.replacing && d.replacement_error))
assert.equal((await guest(img)).status, 200)
await action('edit', {
  ids: ids.slice(0, 10),
  medium: 'paper',
  addTags: ['test-lot'],
  removeTags: ['dragon'],
})
assert(
  (await catalogue()).drawings
    .filter((d) => ids.slice(0, 10).includes(d.id))
    .every((d) => d.tags.includes('test-lot') && !d.tags.includes('dragon'))
)
await action('edit', { ids: [ids[0], '999999'], medium: 'digital' }, 409)
assert.equal((await catalogue()).drawings.find((d) => d.id === ids[0]).medium, 'paper')
console.log('P12 P15 P17 P18 échec isolé, sélection, fusion et ordre')
const file = await png(32)
await upload({ replace: item.id, confirmed: true }, file)
await until((l) =>
  l.drawings.some((d) => d.id === item.id && !d.replacing && d.preview_key !== item.preview_key)
)
assert.equal((await guest(img)).status, 404)
assert.deepEqual(
  Buffer.from(await (await call('/gestion/images/' + item.id + '/original')).arrayBuffer()),
  file
)
await action('deleteGroup', { id: group, ids })
assert.equal((await upload({}, file, 200)).trashed, true)
sql("update drawings set deleted_at=now()-interval '696 hours' where deleted_at is not null")
await action('restore', { ids: ids.slice(0, 3) })
sql("update drawings set deleted_at=now()-interval '720 hours' where deleted_at is not null")
compose('exec', '-T', 'worker', 'node', 'ace', 'gallery:purge')
lib = await catalogue()
assert.equal(lib.groups.length, 0)
assert.equal(lib.drawings.length, 4)
assert(lib.drawings.every((d) => !d.group_id && !d.is_public))
assert.equal(compose('exec', '-T', 'worker', 'ls', '/data/private/originals').split('\n').length, 4)
console.log('R10 restauration privée et purge')
for (let n = 100; n < 157; n++)
  await upload({ drawn_on: '2026-03-03', title: 'Étude ' + n }, await png(n))
const complete = await until(
  (l) => l.drawings.length === 61 && l.drawings.every((d) => d.state === 'available')
)
for (const layout of ['mosaic', 'grid', 'timeline', 'carousel'])
  for (const grouped of [true, false]) {
    const list = results(complete, empty, { ...defaults, layout, grouped }, '', false)
    assert.equal(new Set(list.map((c) => c.item.id)).size, 61)
  }
const desktop = await chromium.launch({ channel: 'chrome' })
try {
  const page = await desktop.newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(url + '/login')
  await page.locator('[name=email]').fill(email)
  await page.locator('[name=password]').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await page.getByRole('button', { name: 'Grille', exact: true }).click()
  const root = page.locator('html')
  const settings = page.getByRole('button', { name: 'Réglages', exact: true })
  await settings.click()
  const cards = page.locator('.theme-grid button')
  await cards.first().waitFor()
  assert.equal(await cards.count(), 11)
  await cards.locator('img').evaluateAll((images) => Promise.all(images.map((img) => img.decode())))
  if (process.env.THEME_SHOTS) await page.screenshot({ path: 'tmp/picker.png' })
  for (const name of [
    'Kintsugi',
    'Kazan',
    'Shinrin',
    'Denki',
    'Ume',
    'Sumi',
    'Sora',
    'Matcha',
    'Koma',
    'Mikan',
  ]) {
    await cards.filter({ hasText: name }).click()
    await page.getByText(/Aperçu privé/).waitFor()
    await page.waitForSelector('html[data-theme="' + name.toLowerCase() + '"]')
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    assert.match(await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily), /PF /)
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 820 })
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        name + ' ' + width
      )
      if (process.env.THEME_SHOTS && width !== 768)
        await page.screenshot({ path: 'tmp/' + name + width + '.png' })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal((await publicData()).settings.theme, 'yoru')
    if (name !== 'Mikan') {
      await page.locator('.selection').getByText('Annuler').click()
      await cards.first().waitFor()
      assert.equal(await root.getAttribute('data-theme'), 'yoru')
    }
  }
  const applyTheme = async () => {
    await page.getByRole('button', { name: 'Appliquer', exact: true }).click()
    await page.locator('.selection').waitFor({ state: 'hidden' })
  }
  await applyTheme()
  await page.reload()
  assert.equal(await root.getAttribute('data-theme'), 'mikan')
  assert.equal((await publicData()).settings.theme, 'mikan')
  const visitor = await desktop.newPage({ viewport: { width: 375, height: 812 } })
  for (const path of ['/', '/login', '/compte/oubli']) {
    await visitor.goto(url + path)
    assert.equal(await visitor.locator('html').getAttribute('data-theme'), 'mikan')
    assert.equal(await visitor.locator('.theme-grid').count(), 0)
    assert.equal(await visitor.evaluate(() => getComputedStyle(document.body).colorScheme), 'light')
  }
  await visitor.close()
  await page.locator('.work').first().click()
  await page.locator('.detail .picture').click()
  await page.locator('.viewer').waitFor()
  assert.equal(
    await page.locator('.surface').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(255, 241, 223)'
  )
  await page.getByRole('button', { name: 'Quitter le plein écran' }).click()
  await page.getByRole('button', { name: 'Fermer', exact: true }).click()
  await settings.click()
  await cards.filter({ hasText: 'Yoru' }).click()
  await applyTheme()
  assert.equal(await root.getAttribute('data-theme'), 'yoru')
  assert.equal((await publicData()).settings.theme, 'yoru')
  console.log('Thèmes, aperçu privé, persistance et retour à Yoru')
  await page
    .locator('.work')
    .nth(0)
    .click({ modifiers: ['ControlOrMeta'] })
  await page
    .locator('.work')
    .nth(9)
    .click({ modifiers: ['Shift'] })
  await page.getByText('10 sélectionnés', { exact: true }).waitFor()
  await page.getByPlaceholder('Rechercher').fill('zzzintrouvable')
  await page.getByText(/dont 10 masqué/).waitFor()
  await page.getByRole('button', { name: 'Voir la sélection' }).click()
  assert.equal(await page.locator('.tile').count(), 10)
  await page.getByRole('button', { name: 'Quitter la sélection' }).click()
  await page.getByPlaceholder('Rechercher').fill('')
  await page.locator('.tile').nth(29).scrollIntoViewIfNeeded()
  const target = page.locator('.work').nth(41)
  await target.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => scrollY)
  await target.click()
  await page.locator('.detail').waitFor()
  await page.getByRole('button', { name: 'Fermer', exact: true }).click()
  assert.equal(await page.evaluate(() => scrollY), before)
  await page.locator('.tile').nth(59).scrollIntoViewIfNeeded()
  await page.locator('.tile').nth(60).waitFor()
  assert.equal(await page.locator('.tile').count(), 61)
  await page.getByRole('button', { name: 'Haut de page' }).click()
  for (const [name, selector] of [
    ['Chronologie', '.timeline'],
    ['Carrousel', '.carousel'],
    ['Mosaïque', '.mosaic'],
  ]) {
    await page.getByRole('button', { name, exact: true }).click()
    await page.locator(selector).first().waitFor()
  }
  console.log('P19 61 dessins, quatre vues et retour au 42e')
} finally {
  await desktop.close()
}
const other = session()
await login(other)
await call('/compte/oubli', { email })
await wait(400)
const oldToken = compose('exec', '-T', 'web', 'cat', '/data/private/mail/reset').split('#').at(-1)
sql("update account_links set expires_at=now()-interval '1 minute'")
await call('/compte/reset', { token: oldToken, password }, null, 410)
await call('/compte/oubli', { email })
await wait(500)
const token = compose('exec', '-T', 'web', 'cat', '/data/private/mail/reset').split('#').at(-1)
await call('/compte/reset', { token, password: '123456789' }, null, 422)
const reset = { token, password: 'reset12345' }
await call('/compte/reset', reset)
await call('/compte/reset', reset, null, 410)
await other('/gestion', undefined, undefined, 302)
const renewed = session()
await login(renewed, reset.password)
const second = session()
await login(second, reset.password)
await renewed(
  '/gestion/compte/password',
  { current: reset.password, password: '123456789' },
  null,
  422
)
await renewed('/gestion/compte/password', { current: reset.password, password })
await renewed('/gestion')
await second('/gestion', undefined, undefined, 302)
await login(second)
await renewed('/gestion/compte/email', { current: password, email: 'nouveau@example.test' })
const mailToken = compose('exec', '-T', 'web', 'cat', '/data/private/mail/adresse')
  .split('#')
  .at(-1)
assert.equal(sql('select email from owners'), email)
await renewed('/compte/adresse', { token: mailToken })
assert.equal(sql('select email from owners'), 'nouveau@example.test')
await second('/gestion')
await renewed('/gestion/compte/logout', {})
await second('/gestion', undefined, undefined, 302)
await renewed('/gestion', undefined, undefined, 302)
console.log('P10 lien à usage unique et révocation')
