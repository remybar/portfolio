export async function api(path: string, data?: object, file?: File): Promise<any> {
  const token = document.cookie
    .split('; ')
    .find((s) => s.startsWith('XSRF-TOKEN='))
    ?.slice(11)
  const response = await fetch(path, {
    method: data ? 'POST' : 'GET',
    headers: {
      'Accept': 'application/json',
      'X-XSRF-TOKEN': decodeURIComponent(token || ''),
      ...(file
        ? {
            'Content-Type': 'application/octet-stream',
            'X-Drawing': btoa(
              Array.from(new TextEncoder().encode(JSON.stringify(data)), (c) =>
                String.fromCharCode(c)
              ).join('')
            ),
          }
        : { 'Content-Type': 'application/json' }),
    },
    body: file || JSON.stringify(data),
  })
  if (response.redirected || !response.headers.get('content-type')?.includes('json'))
    throw Error('Session expirée. Reconnectez-vous.')
  const result = await response.json()
  if (!response.ok) {
    if (Array.isArray(result.details)) {
      if (
        !confirm(
          'Mise en ligne de ' +
            result.details.length +
            ' dessin(s)\n' +
            result.details
              .map((d: { title: string; id: string }) => d.title || 'Sans titre n°' + d.id)
              .join('\n') +
            '\nConfirmer cette opération ?'
        )
      )
        throw Error('Opération annulée.')
      return api(path, { ...data, publication: result.details })
    }
    throw Error(result.message || result.errors?.[0]?.message || 'Opération impossible.')
  }
  return result
}
