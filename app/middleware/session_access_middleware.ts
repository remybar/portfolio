import { ownerId } from '#services/portfolio'
import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class SessionAccessMiddleware {
  async handle({ auth, response, session }: HttpContext, next: NextFn, only: 'guest' | 'owner') {
    response.header('Cache-Control', 'private, no-store')
    response.header('X-Robots-Tag', 'noindex, nofollow')
    let access = (await auth.check()) ? 'owner' : 'guest'
    if (access === 'owner' && auth.getUserOrFail().id !== ownerId())
      return response.notFound('Introuvable')
    if (access === 'owner') {
      const generation = auth.getUserOrFail().generation
      if (auth.use('web').viaRemember) {
        session.put('generation', generation)
        session.put('remembered', true)
      }
      if (session.get('generation', 0) !== generation) {
        await auth.use('web').logout()
        session.clear()
        access = 'guest'
      }
    }
    if (access === only) return next()
    return response
      .redirect()
      .withQs(false)
      .toPath(access === 'owner' ? '/gestion' : '/login')
  }
}
