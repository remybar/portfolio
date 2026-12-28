import { ownerId } from '#services/portfolio'
import hash from '@adonisjs/core/services/hash'
import type { HttpContext } from '@adonisjs/core/http'
import { errors as limiterErrors } from '@adonisjs/limiter'
import limiter from '@adonisjs/limiter/services/main'
import { login } from '#validators/owner'
import Owner from '#models/owner'

const attempts = limiter.use({ requests: 5, duration: '1 minute' })

export default class SessionsController {
  async create({ session, request, inertia }: HttpContext) {
    const expired = session.flashMessages.get('expiredForm') === '/login'
    return inertia.render('login', {
      csrfToken: request.csrfToken,
      error: expired ? 'Le formulaire a expiré. Veuillez vous reconnecter.' : undefined,
    })
  }

  async store({ auth, session, request, response, inertia }: HttpContext) {
    const key = `login:${ownerId()}:${request.ip()}`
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
      const owner = await Owner.find(ownerId())
      if (
        owner &&
        (await hash.verify(owner.password, data.password)) &&
        owner.email === data.email
      ) {
        await attempts.delete(key)
        await auth.use('web').login(owner, data.remember)
        session.put('generation', owner.generation)
        session.put('remembered', !!data.remember)
        return response.redirect().withQs(false).toPath('/gestion')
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
