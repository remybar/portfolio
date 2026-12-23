import { ExceptionHandler, type HttpContext } from '@adonisjs/core/http'
import { errors } from '@adonisjs/shield'

export default class HttpExceptionHandler extends ExceptionHandler {
  async handle(error: unknown, ctx: HttpContext) {
    const path = ctx.route?.pattern
    if (error instanceof errors.E_BAD_CSRF_TOKEN && (path === '/logout' || path === '/login')) {
      // Ne jamais rejouer automatiquement une action dont le jeton a expiré.
      ctx.session.flash('expiredForm', path)
      return ctx.response
        .redirect()
        .withQs(false)
        .toPath(path === '/logout' ? '/gestion' : '/login')
    }
    return super.handle(error, ctx)
  }
}
