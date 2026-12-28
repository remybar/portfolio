import { themeFor, themes } from '#services/themes'
import { ownerId } from '#services/portfolio'
import db from '@adonisjs/lucid/services/db'
import type { TransactionClientContract } from '@adonisjs/lucid/types/database'
import env from '#start/env'

export type Tx = TransactionClientContract
export const limit = Number(process.env.UPLOAD_MAX_FILES || 100)
if (!Number.isSafeInteger(limit) || limit < 1) throw Error('UPLOAD_MAX_FILES invalide')
export const root = env.get('PRIVATE_STORAGE')
export const maxBytes = env.get('UPLOAD_MAX_BYTES', 100000000)
export const expired = "deleted_at <= now() - interval '720 hours'"
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message)
  }
}
export function check(
  value: unknown,
  message = 'Paramètres invalides.',
  status = 422
): asserts value {
  if (!value) throw new Problem(status, message)
}
export function identifier(value: unknown) {
  check(/^[1-9]\d{0,17}$/.test(String(value)))
  return String(value)
}
export function clean(value: unknown, max = 200) {
  check(typeof value === 'string' && value.trim().length <= max && !value.includes('\0'))
  return value.trim()
}
export function tags(values: unknown) {
  check(Array.isArray(values) && values.length <= 100)
  return [
    ...new Set(values.map((v) => clean(v, 64).replace(/\s+/g, ' ').toLowerCase()).filter(Boolean)),
  ]
}
export function metadata(data: Record<string, unknown>, group = false) {
  const result: Record<string, unknown> = {}
  for (const key of ['favorite', 'is_public', 'pinned']) {
    if (key in data) {
      check(typeof data[key] === 'boolean')
      result[key] = data[key]
    }
  }
  if ('title' in data) {
    result.title = clean(data.title ?? '')
    if (group) check(result.title, 'Titre obligatoire.')
  }
  if ('description' in data) result.description = clean(data.description ?? '', 5000)
  if ('tags' in data) result.tags = tags(data.tags)
  if (!group) {
    if ('medium' in data) {
      check(['digital', 'paper'].includes(String(data.medium)))
      result.medium = data.medium
    }
    if ('drawn_on' in data) {
      const day = String(data.drawn_on)
      check(
        /^\d{4}-\d\d-\d\d$/.test(day) &&
          Date.parse(day) > -62135596800001 &&
          new Date(day).toISOString().slice(0, 10) === day,
        'Date invalide.'
      )
      result.drawn_on = day
    }
    if ('group_id' in data) result.group_id = data.group_id ? identifier(data.group_id) : null
  }
  return result
}
export function slug(title: string | null) {
  return (title || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
export function urlFor(item: { id: string; title: string | null }, group = false) {
  const suffix = slug(item.title)
  return '/' + (group ? 'groupes' : 'dessins') + '/' + item.id + (suffix ? '/' + suffix : '')
}
export async function serialize(trx: Tx) {
  // Les mutations du propriétaire sont courtes. Aucun transfert ni conversion sous ce verrou.
  await trx.rawQuery('select pg_advisory_xact_lock(-76543)')
}
export async function covers(trx: Tx) {
  await trx.rawQuery(
    `update collections c set cover=(select id from drawings d where d.group_id=c.id
    and d.deleted_at is null order by position,id limit 1)
    where c.owner_id=? and not exists(select 1 from drawings d where d.group_id=c.id and d.id=c.cover and d.deleted_at is null)`,
    [ownerId()]
  )
}
export const visible = `d.deleted_at is null and d.replacement_for is null and d.is_public
  and (d.group_id is null or g.is_public) and j.state='available' and j.preview_key is not null`
export const joins =
  'from drawings d join file_jobs j on j.file_id=d.source_id left join collections g on g.id=d.group_id'
export async function preferences() {
  const owner = await db.from('owners').where('id', ownerId()).select('settings').first()
  return owner?.settings ?? {}
}
type RecordItem = {
  id: string
  title: string | null
  created_at: Date
  updated_at: Date
  pinned?: boolean
  medium?: string
  group_id?: string
  deleted_at?: Date
  cover?: string | null
  rank: number
  drawn_on?: string
  added?: number
  modified?: number
}
function itemKey(i: RecordItem) {
  return (i.medium ? 'd' : 'g') + i.id
}
function orders(items: RecordItem[]) {
  const order: Record<string, string[]> = {}
  for (const field of ['created_at', 'updated_at'] as const) {
    const rank = field === 'created_at' ? 'added' : 'modified'
    items
      .sort((a, b) => a[field].getTime() - b[field].getTime())
      .forEach((item, i) => {
        item[rank] = i
      })
  }
  for (const field of ['date', 'title', 'added', 'modified'] as const)
    for (const asc of [false, true]) {
      const sorted = items.toSorted((a, b) => {
        const pins = Number(b.pinned) - Number(a.pinned)
        const delta =
          field === 'date'
            ? (a.drawn_on || '').localeCompare(b.drawn_on || '')
            : field === 'title'
              ? (a.title || 'Sans titre').localeCompare(b.title || 'Sans titre', 'fr', {
                  numeric: true,
                })
              : a[field]! - b[field]!
        return (
          pins ||
          delta * (asc ? 1 : -1) ||
          itemKey(a).localeCompare(itemKey(b), 'fr', { numeric: true })
        )
      })
      order[field + Number(asc)] = sorted.map(itemKey)
    }
  return order
}
export async function catalogue(owner: boolean) {
  const settings = await preferences()
  const theme = themeFor(settings.theme).id
  const snapshot = await db.transaction(async (trx) => {
    await trx.rawQuery('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY')
    const drawings = await trx.rawQuery(
      `select d.id,d.title,d.description,d.tags,d.medium,d.drawn_on::text,d.group_id,
    j.width,j.height,j.preview_key,d.created_at,d.updated_at,
    row_number() over(partition by d.group_id,(d.deleted_at is null) order by d.position,d.id)::int as rank,d.pinned
    ${
      owner
        ? `,d.favorite,d.is_public,d.deleted_at,d.replacement_error,j.state,
      exists(select 1 from drawings r where r.replacement_for=d.id) as replacing`
        : ''
    }
    ${joins} where d.owner_id=? and ${owner ? 'd.replacement_for is null' : visible} order by d.id`,
      [ownerId()]
    )
    const groups = await trx.rawQuery(
      `select c.id,c.title,c.description,c.tags,c.cover,c.pinned,c.created_at,c.updated_at
    ${owner ? ',c.favorite,c.is_public' : ''}
    from collections c where c.owner_id=? ${owner ? '' : `and c.is_public and exists(select 1 ${joins} where d.group_id=c.id and ${visible})`}`,
      [ownerId()]
    )
    return { drawings: drawings.rows, groups: groups.rows }
  })
  const drawings: RecordItem[] = snapshot.drawings
  const groups: RecordItem[] = snapshot.groups
  const membership = Map.groupBy(
    drawings.filter((d) => !d.deleted_at),
    (d) => d.group_id
  )
  for (const g of groups) {
    const members = membership.get(g.id) || []
    if (!members.some((d) => d.id === g.cover))
      g.cover = members.find((d) => d.rank === 1)?.id ?? null
    g.drawn_on = members
      .map((d) => d.drawn_on)
      .sort()
      .at(-1)
  }
  const items = [...drawings, ...groups]
  const order = orders(items)
  if (!owner)
    for (const item of items) {
      delete item.pinned
      Reflect.deleteProperty(item, 'created_at')
      Reflect.deleteProperty(item, 'updated_at')
    }
  return {
    ...snapshot,
    order,
    settings: owner ? { ...settings, theme } : { visitor: settings.visitor, theme },
    ...(owner ? { limit, maxBytes, themes } : {}),
  }
}
