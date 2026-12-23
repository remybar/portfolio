import type { HttpContext } from '@adonisjs/core/http'
import type { NextFn } from '@adonisjs/core/types/http'

export default class OwnerMiddleware {
  async handle({ auth, response }: HttpContext, next: NextFn) {
    response.header('Cache-Control', 'private, no-store')
    if (!(await auth.check())) return response.redirect().withQs(false).toPath('/login')
    return next()
  }
}
