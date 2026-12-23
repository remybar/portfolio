import router from '@adonisjs/core/services/router'
import { readiness } from '#services/readiness'

router.get('/', async ({ inertia }) => inertia.render('status', await readiness()))
router.get('/ready', async ({ response }) => {
  const status = await readiness()
  return response.status(status.web ? 200 : 503).send(status)
})
