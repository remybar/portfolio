import router from '@adonisjs/core/services/router'
import { readiness } from '#services/readiness'
import { middleware } from '#start/kernel'

const DrawingsController = () => import('#controllers/drawings_controller')
const SessionsController = () => import('#controllers/sessions_controller')

// La sonde Docker ne doit pas créer de session à chaque appel.
router.get('/ready', async ({ response }) => {
  const status = await readiness()
  return response.status(status.web ? 200 : 503).send(status)
})

router
  .group(() => {
    router.get('/', async ({ inertia }) => inertia.render('status', await readiness()))

    router
      .group(() => {
        router.get('/login', [SessionsController, 'create'])
        router.post('/login', [SessionsController, 'store'])
      })
      .use(middleware.access('guest'))

    router
      .group(() => {
        router.get('/gestion', async ({ inertia, request, session }) =>
          inertia.render('status', {
            ...(await readiness()),
            logoutToken: request.csrfToken,
            logoutExpired: session.flashMessages.get('expiredForm') === '/logout',
          })
        )
        router.post('/gestion/dessins', [DrawingsController, 'store'])
        router.post('/logout', [SessionsController, 'destroy'])
      })
      .use(middleware.access('owner'))
  })
  .use([middleware.session(), middleware.shield(), middleware.auth()])
