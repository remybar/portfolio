import { errors } from '@adonisjs/auth'
import type { HttpContext } from '@adonisjs/core/http'
import { errors as limiterErrors } from '@adonisjs/limiter'
import limiter from '@adonisjs/limiter/services/main'
import vine from '@vinejs/vine'
import Owner from '#models/owner'

const attempts = limiter.use({ requests: 5, duration: '1 minute' })

const login = vine.create({
  email: vine.string().trim().toLowerCase().email().maxLength(254),
  password: vine.string().maxLength(256),
  remember: vine.boolean().optional(),
})

export default class SessionsController {
  async create({ auth, request, response, inertia }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    if (await auth.check()) return response.redirect().withQs(false).toPath('/gestion')
    return inertia.render('login', { csrfToken: request.csrfToken })
  }

  async store({ auth, request, response, inertia }: HttpContext) {
    response.header('Cache-Control', 'no-store')
    if (await auth.check()) return response.redirect().withQs(false).toPath('/gestion')

    const key = `login:${request.ip()}`
    try {
      await attempts.consume(key)
    } catch (error) {
      if (!(error instanceof limiterErrors.E_TOO_MANY_REQUESTS)) throw error
      response.status(429).header('Retry-After', error.response.availableIn)
      return inertia.render('login', {
        csrfToken: request.csrfToken,
        error: 'Trop de tentatives. Réessayez dans une minute.',
      })
    }

    const [invalid, data] = await login.tryValidate(request.body())
    if (!invalid) {
      try {
        const owner = await Owner.verifyCredentials(data.email, data.password)
        await attempts.delete(key)
        await auth.use('web').login(owner, data.remember)
        return response.redirect().withQs(false).toPath('/gestion')
      } catch (error) {
        if (!(error instanceof errors.E_INVALID_CREDENTIALS)) throw error
      }
    }

    response.status(422)
    return inertia.render('login', {
      csrfToken: request.csrfToken,
      error: 'Adresse e-mail ou mot de passe incorrect.',
    })
  }

  async destroy({ auth, session, response }: HttpContext) {
    await auth.use('web').logout()
    session.clear()
    session.regenerate()
    return response.redirect().withQs(false).toPath('/')
  }
}
