import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'
import db from '@adonisjs/lucid/services/db'
import { portfolio, primary } from '#services/portfolio'
import { themeFor } from '#services/themes'

export default class DomainMiddleware {
  async handle({ request, response, view }: HttpContext, next: NextFn) {
    const host = request.header('host')?.toLowerCase().replace(/:\d+$/, '')
    if (!host || !/^[a-z0-9.-]+$/.test(host)) return response.notFound('Introuvable')
    const first = host === primary.hostname
    const owner = await db
      .from('owners')
      .select('id', 'settings')
      .where(first ? { id: 1 } : { domain: host })
      .first()
    if (!first && !owner) return response.notFound('Introuvable')
    view.share({ theme: themeFor(owner?.settings?.theme).id })
    return portfolio.run(
      { id: first ? 1 : owner.id, origin: first ? primary.origin : 'https://' + host },
      next
    )
  }
}
