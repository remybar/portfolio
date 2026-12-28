import router from '@adonisjs/core/services/router'
import { readiness } from '#services/readiness'
import { middleware } from '#start/kernel'

const Gallery = () => import('#controllers/gallery_controller')
const Account = () => import('#controllers/account_controller')
const DrawingsController = () => import('#controllers/drawings_controller')
const SessionsController = () => import('#controllers/sessions_controller')

// La sonde Docker ne doit pas créer de session à chaque appel.
router.get('/ready', async ({ response }) => {
  const status = await readiness()
  return response.status(status.web ? 200 : 503).send(status)
})

router
  .group(() => {
    router.get('/', [Gallery, 'page'])
    router.get('/dessins/:id/:slug?', [Gallery, 'page']).as('drawing')
    router.get('/groupes/:id/:slug?', [Gallery, 'page']).as('collection')
    router.get('/images/:id/:size/:key', [Gallery, 'image'])
    router.get('/sitemap.xml', [Gallery, 'sitemap'])
    router.get('/compte/:kind', [Account, 'form'])
    router.post('/compte/:kind', [Account, 'submit'])

    router
      .group(() => {
        router.get('/login', [SessionsController, 'create'])
        router.post('/login', [SessionsController, 'store'])
      })
      .use(middleware.access('guest'))

    router
      .group(() => {
        router.get('/gestion', [Gallery, 'management'])
        router.get('/gestion/catalogue', [Gallery, 'data'])
        router.post('/gestion/reservations', [Gallery, 'reserve'])
        router.post('/gestion/reservations/liberer', [Gallery, 'release'])
        router.get('/gestion/stockage', [Gallery, 'storage'])
        router.get('/gestion/images/:id/:size/:key?', [Gallery, 'image']).as('privateImage')
        router.post('/gestion/actions/:action', [Gallery, 'mutate'])
        router.post('/gestion/compte/:kind', [Account, 'manage'])
        router.post('/gestion/dessins', [DrawingsController, 'store'])
        router.post('/logout', [SessionsController, 'destroy'])
      })
      .use(middleware.access('owner'))
  })
  .use([middleware.domain(), middleware.session(), middleware.shield(), middleware.auth()])
