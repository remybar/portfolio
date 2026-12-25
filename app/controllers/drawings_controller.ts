import { Problem } from '#services/gallery'
import type { HttpContext } from '@adonisjs/core/http'
import { uploadDrawing, UploadError } from '#services/drawing_upload'

export default class DrawingsController {
  async store({ request, response, logger }: HttpContext) {
    try {
      const result = await uploadDrawing(request.request)
      return result.status === 'created' ? response.created(result) : response.ok(result)
    } catch (error) {
      request.request.resume()
      if (error instanceof UploadError || error instanceof Problem) {
        return response.status(error.status).send({ message: error.message })
      }
      logger.error({ err: error }, 'Dépôt impossible')
      return response.status(503).send({ message: 'Dépôt non confirmé. Veuillez réessayer.' })
    }
  }
}
