import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class SessionAccessMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn, only: 'guest' | 'owner') {
    response.header('Cache-Control', 'private, no-store')
    const access = (await auth.check()) ? 'owner' : 'guest'
    if (access === only) return next()
    return response
      .redirect()
      .withQs(false)
      .toPath(access === 'owner' ? '/gestion' : '/login')
  }
}
