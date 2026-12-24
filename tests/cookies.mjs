export function updateCookies(cookies, response) {
  for (const cookie of response.headers.getSetCookie()) {
    const [name, value] = cookie.split(';')[0].split('=')
    if (value) cookies.set(name, value)
    else cookies.delete(name)
  }
}
