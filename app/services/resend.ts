type Message = { to: string; subject: string; text: string }

export async function sendWithResend(
  message: Message,
  request = fetch,
  deliveryId?: string
): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim()
  const from = process.env.MAIL_FROM?.trim()
  if (!key || !from) return false

  try {
    const response = await request('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
      headers: {
        ...(deliveryId ? { 'Idempotency-Key': deliveryId } : {}),
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json',
        'User-Agent': 'portfolio/1.0',
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
    })
    if (!response.ok) {
      await response.body?.cancel()
      return false
    }
    const result = (await response.json()) as { id?: string }
    return typeof result.id === 'string' && result.id.length > 0
  } catch {
    // Ne pas transmettre au journal les en-têtes ou le lien de récupération.
    return false
  }
}
