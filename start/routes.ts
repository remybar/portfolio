import router from '@adonisjs/core/services/router'
import { readiness } from '#services/readiness'
import { middleware } from '#start/kernel'

const SessionsController = () => import('#controllers/sessions_controller')

// La sonde Docker ne doit pas créer de session à chaque appel.
router.get('/ready', async ({ response }) => {
  const status = await readiness()
  return response.status(status.web ? 200 : 503).send(status)
})

router
  .group(() => {
    router.get('/', async ({ inertia }) => inertia.render('status', await readiness()))
    router.get('/login', [SessionsController, 'create'])
    router.post('/login', [SessionsController, 'store'])

    router
      .group(() => {
        router.get('/gestion', async ({ inertia, request }) =>
          inertia.render('status', { ...(await readiness()), logoutToken: request.csrfToken })
        )
        router.post('/logout', [SessionsController, 'destroy'])
      })
      .use(middleware.owner())
  })
  .use([middleware.session(), middleware.shield(), middleware.auth()])
