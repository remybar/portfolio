import assert from 'node:assert/strict'

const url = process.argv[2]
const credentials = { email: process.env.OWNER_EMAIL, password: process.env.OWNER_PASSWORD }
const other = { email: process.env.OTHER_EMAIL, password: process.env.OTHER_PASSWORD }

// Inertia indique la version des ressources à envoyer pour recevoir les pages JSON.
const initial = await fetch(url, { headers: { 'x-inertia': 'true' } })
const version = initial.headers.get('x-inertia-version')
assert.ok(version)
await initial.body?.cancel()

function browser(cookies = new Map()) {
  async function visit(path, form, csrf = true) {
    const headers = { cookie: Array.from(cookies, ([key, value]) => `${key}=${value}`).join('; ') }
    if (!form) {
      headers['x-inertia'] = 'true'
      headers['x-inertia-version'] = version
    }
    if (csrf && form && !form._csrf) headers['x-xsrf-token'] = cookies.get('XSRF-TOKEN')
    const response = await fetch(url + path, {
      method: form ? 'POST' : 'GET',
      redirect: 'manual',
      headers,
      body: form && new URLSearchParams(form),
    })
    for (const cookie of response.headers.getSetCookie()) {
      const [name, value] = cookie.split(';')[0].split('=')
      if (value) cookies.set(name, value)
      else cookies.delete(name)
    }
    if (!response.ok || form) await response.body?.cancel()
    return response
  }
  return { visit, cookies }
}

function redirects(response, path) {
  assert.ok([302, 303].includes(response.status), `${response.url} → ${response.status}`)
  assert.equal(response.headers.get('location'), path)
}

const guest = browser()
redirects(await guest.visit('/gestion'), '/login')
const publicPage = await (await guest.visit('/')).json()
assert.equal(publicPage.props.logoutToken, undefined)
const loginPage = await (await guest.visit('/login')).json()
assert.equal(loginPage.component, 'login')
assert.ok(loginPage.props.csrfToken)
redirects(await guest.visit('/logout', {}), '/login')
redirects(await guest.visit('/login', credentials, false), '/login')
assert.ok((await (await guest.visit('/login')).json()).props.error)
redirects(await guest.visit('/gestion'), '/login')
assert.equal((await guest.visit('/register')).status, 404)

const owner = browser()
const { props } = await (await owner.visit('/login')).json()
const guestId = owner.cookies.get('adonis-session')
assert.ok(guestId)
assert.equal((await owner.visit('/login', other)).status, 422)
assert.equal((await owner.visit('/login', { ...credentials, password: 'incorrect' })).status, 422)
redirects(await owner.visit('/gestion'), '/login')
const login = await owner.visit('/login', { ...credentials, _csrf: props.csrfToken })
redirects(login, '/gestion')
assert.notEqual(owner.cookies.get('adonis-session'), guestId)
const session = login.headers.getSetCookie().find((cookie) => cookie.startsWith('adonis-session='))
assert.match(session, /HttpOnly/i)
assert.match(session, /SameSite=Lax/i)
assert.match(session, /Secure/i)
assert.doesNotMatch(session, /Max-Age|Expires/i)
assert.ok(!owner.cookies.has('remember_web'))
redirects(await owner.visit('/login'), '/gestion')
const management = await owner.visit('/gestion')
assert.equal(management.status, 200)
assert.match(management.headers.get('cache-control'), /no-store/)
const { logoutToken } = (await management.json()).props
assert.ok(logoutToken)
await owner.visit('/logout', {}, false)
assert.equal((await owner.visit('/gestion')).status, 200)
const saved = browser(new Map(owner.cookies))
redirects(await owner.visit('/logout', { _csrf: logoutToken }), '/')
redirects(await saved.visit('/gestion'), '/login')

const remembered = browser()
await remembered.visit('/login')
const persistentLogin = await remembered.visit('/login', { ...credentials, remember: '1' })
redirects(persistentLogin, '/gestion')
const token = persistentLogin.headers
  .getSetCookie()
  .find((cookie) => cookie.startsWith('remember_web='))
assert.match(token, /Max-Age=2592000/i)
assert.match(token, /HttpOnly/i)
assert.match(token, /Secure/i)

// Une page restée ouverte envoie encore le jeton CSRF de la session perdue.
const oldPage = await (await remembered.visit('/gestion')).json()
const reopened = browser(new Map([['remember_web', remembered.cookies.get('remember_web')]]))
redirects(await reopened.visit('/logout', { _csrf: oldPage.props.logoutToken }), '/gestion')
const refreshed = await (await reopened.visit('/gestion')).json()
assert.equal(refreshed.props.logoutExpired, true)
assert.notEqual(refreshed.props.logoutToken, oldPage.props.logoutToken)
const beforeLogout = browser(new Map(reopened.cookies))
redirects(await reopened.visit('/logout', { _csrf: refreshed.props.logoutToken }), '/')
redirects(await beforeLogout.visit('/gestion'), '/login')

for (let index = 0; index < 5; index++) {
  const attempt = browser()
  await attempt.visit('/login')
  assert.equal(
    (await attempt.visit('/login', { ...credentials, password: 'incorrect' })).status,
    422
  )
}
const blocked = browser()
await blocked.visit('/login')
assert.equal((await blocked.visit('/login', credentials)).status, 429)
redirects(await blocked.visit('/gestion'), '/login')
