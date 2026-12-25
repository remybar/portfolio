import { join } from 'node:path'
import { readdir, stat } from 'node:fs/promises'
import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import env from '#start/env'
import { catalogue, joins, preferences, root, urlFor, visible } from '#services/gallery'
import { change } from '#services/changes'

const base = env.get('APP_URL').replace(/\/$/, '')
async function headers({ response }: HttpContext, owner = false) {
  response.header('Cache-Control', 'private, no-store')
  const settings = owner ? {} : await preferences()
  const allow = settings.indexing === true
  if (!allow) response.header('X-Robots-Tag', 'noindex, nofollow')
  return allow
}
export default class GalleryController {
  async management(ctx: HttpContext) {
    await headers(ctx, true)
    return ctx.inertia.render('gallery', {
      owner: true,
      initial: await catalogue(true),
      logoutToken: ctx.request.csrfToken,
      logoutExpired: ctx.session.flashMessages.get('expiredForm') === '/logout',
    })
  }
  async data(ctx: HttpContext) {
    await headers(ctx, true)
    return catalogue(true)
  }
  async page(ctx: HttpContext) {
    const indexed = await headers(ctx)
    const initial = await catalogue(false)
    const group = ctx.request.url().startsWith('/groupes/')
    let title = 'portfolio'
    let description = ''
    let canonical = '/'
    if (ctx.params.id) {
      const item = (group ? initial.groups : initial.drawings).find(
        (d: { id: string }) => d.id === ctx.params.id
      )
      if (!item) return ctx.response.notFound('Introuvable')
      canonical = urlFor(item, group)
      if (ctx.request.url() !== canonical) return ctx.response.redirect().toPath(canonical)
      title = item.title || 'Sans titre'
      description = item.description || ''
    }
    ctx.view.share({ seo: indexed ? { title, description, url: base + canonical } : null })
    return ctx.inertia.render('gallery', { owner: false, initial })
  }
  async sitemap(ctx: HttpContext) {
    if (!(await headers(ctx))) return ctx.response.notFound('Introuvable')
    const { drawings, groups } = await catalogue(false)
    const paths = [
      '/',
      ...drawings.map((d: Parameters<typeof urlFor>[0]) => urlFor(d)),
      ...groups.map((g: Parameters<typeof urlFor>[0]) => urlFor(g, true)),
    ]
    return ctx.response
      .type('application/xml')
      .send(
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
          paths.map((path) => '<url><loc>' + base + path + '</loc></url>').join('') +
          '</urlset>'
      )
  }
  async image(ctx: HttpContext) {
    const { params, response } = ctx
    const owner = ctx.request.url().startsWith('/gestion/')
    await headers(ctx, owner)
    const original = params.size === 'original'
    const allowed = owner ? ['200', '600', '1920', '3840', 'original'] : ['200', '600', '1920']
    if (!allowed.includes(params.size) || !/^\d{1,18}$/.test(params.id))
      return response.notFound('Introuvable')
    const {
      rows: [file],
    } = await db.rawQuery(
      `select d.source_id,d.format,j.preview_key ${joins} where d.id=? and ${owner ? 'd.replacement_for is null' : visible}`,
      [params.id]
    )
    if (!file) return response.notFound('Introuvable')
    if (original) {
      response.header(
        'Content-Disposition',
        `attachment; filename="dessin-${params.id}.${file.format}"`
      )
      return response
        .type('application/octet-stream')
        .download(join(root, 'originals', file.source_id))
    }
    if (!file.preview_key || file.preview_key !== params.key)
      return response.notFound('Introuvable')
    return response
      .type('image/webp')
      .download(join(root, 'previews', file.source_id, file.preview_key, params.size + '.webp'))
  }
  async mutate({ request, params }: HttpContext) {
    return change(params.action, request.body())
  }
  async storage() {
    async function bytes(path: string): Promise<number> {
      const entries = await readdir(path, { withFileTypes: true }).catch(
        (e: NodeJS.ErrnoException) => {
          if (e.code === 'ENOENT') return []
          throw e
        }
      )
      let sum = 0
      for (const entry of entries) {
        const full = join(path, entry.name)
        if (entry.isDirectory()) sum += await bytes(full)
        if (entry.isFile()) {
          const info = await stat(full).catch(() => ({ size: 0 }))
          sum += info.size
        }
      }
      return sum
    }
    return {
      originals: await bytes(join(root, 'originals')),
      previews: await bytes(join(root, 'previews')),
    }
  }
}
