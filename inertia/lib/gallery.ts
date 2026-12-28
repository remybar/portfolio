export type Item = {
  id: string
  title: string
  description: string
  tags: string[]
  medium?: string
  group_id?: string
  cover?: string
  drawn_on: string
  favorite?: boolean
  is_public?: boolean
  pinned?: boolean
  state?: string
  preview_key?: string
  width: number
  height: number
  rank: number
  added: number
  modified: number
  created_at?: string
  updated_at?: string
  deleted_at?: string
  replacing?: boolean
  replacement_error?: boolean
}
export type Options = {
  layout: string
  grouped: boolean
  sort: string
  ascending: boolean
  size: string
  titles: boolean
  dates: boolean
  labels: boolean
}
export type Settings = {
  theme?: string
  visitor?: Options
  owner?: Options
  indexing?: boolean
  publicGroup?: boolean
  publicDrawing?: boolean
  medium?: string
}
export type Library = {
  drawings: Item[]
  groups: Item[]
  order: Record<string, string[]>
  themes: { id: string; name: string; thumbnail: string; mode: 'light' | 'dark' }[]
  settings: Settings
  limit: number
  maxBytes: number
}
export type Change = (action: string, data: object) => Promise<void>
export const defaults: Options = {
  layout: 'mosaic',
  grouped: true,
  sort: 'date',
  ascending: false,
  size: 'medium',
  titles: true,
  dates: false,
  labels: false,
}
export const empty = {
  q: '',
  tags: [] as string[],
  any: false,
  medium: '',
  start: '',
  end: '',
  kind: '',
  visibility: '',
  missing: '',
  favorites: false,
}
export type Filters = typeof empty
export const title = (i: Item) => i.title || 'Sans titre'
export const key = (i: Item) => (i.medium ? 'd' : 'g') + i.id
export const date = (day: string) => (day ? day.split('-').reverse().join('/') : '')
export const statusLabel = (i: Item) =>
  i.replacing
    ? 'Remplacement…'
    : i.replacement_error
      ? 'Remplacement échoué'
      : {
          pending: 'En attente',
          processing: 'En traitement',
          failed: 'En erreur',
          available: 'Disponible',
        }[i.state || ''] || 'Disponible'
export const image = (item: Item, size: number, owner: boolean) =>
  (owner ? '/gestion' : '') + '/images/' + item.id + '/' + size + '/' + item.preview_key
export const today = () => new Date().toLocaleDateString('sv-SE')
export function path(item: Item) {
  const slug = (item.title || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return '/' + (item.medium ? 'dessins' : 'groupes') + '/' + item.id + (slug ? '/' + slug : '')
}
export const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const allTags = (items: Item[]) => [...new Set(items.flatMap((i) => i.tags))].sort()
export function matches(d: Item, g: Item | undefined, f: Filters) {
  const tags = [...d.tags, ...(g?.tags || [])]
  const text = normalize([d.title, d.description, g?.title, g?.description, ...tags].join(' '))
  return (
    normalize(f.q)
      .trim()
      .split(/\s+/)
      .every((t) => text.includes(t)) &&
    (!f.tags.length || f.tags[f.any ? 'some' : 'every']((t) => tags.includes(t))) &&
    (!f.medium || d.medium === f.medium) &&
    (!f.start || d.drawn_on >= f.start) &&
    (!f.end || d.drawn_on <= f.end) &&
    (!f.visibility || (f.visibility === 'public') === !!d.is_public) &&
    (!f.favorites || d.favorite || g?.favorite) &&
    (!f.missing ||
      (f.missing === 'tags' ? !tags.length : f.missing === 'group' ? !g : !d.description))
  )
}
export type Card = {
  item: Item
  photo?: Item
  members: Item[]
  total: number
  period: string
  day: string
}
export function results(lib: Library, f: Filters, p: Options, scope: string, trash: boolean) {
  const groups = new Map(lib.groups.map((g) => [g.id, g]))
  const active = lib.drawings.filter((d) => !!d.deleted_at === trash)
  const hits = active.filter((d) => matches(d, groups.get(d.group_id || ''), f))
  const filtering = !!(
    f.tags.length ||
    f.q ||
    f.favorites ||
    f.visibility ||
    f.missing ||
    f.medium ||
    f.start ||
    f.end
  )
  const cards: Card[] = []
  const grouped = !scope && !trash && (f.kind ? f.kind === 'groups' : p.grouped)
  for (const d of hits) {
    if (scope ? d.group_id !== scope : grouped && (d.group_id || f.kind === 'groups')) continue
    cards.push({
      item: d,
      photo: d,
      members: [d],
      total: 1,
      day: d.drawn_on,
      period: date(d.drawn_on),
    })
  }
  if (grouped)
    for (const g of lib.groups) {
      const members = hits.filter((d) => d.group_id === g.id).sort((a, b) => a.rank - b.rank)
      const total = active.filter((d) => d.group_id === g.id).length
      if (!members.length && (total || (filtering && !matches(g, undefined, f)))) continue
      const days = members.map((d) => d.drawn_on).sort()
      const day = days.at(-1) || ''
      const photo = (!filtering && members.find((d) => d.id === g.cover)) || members[0]
      cards.push({
        item: g,
        photo,
        members,
        total,
        day,
        period: days[0] && days[0] !== day ? date(days[0]) + ' – ' + date(day) : date(day),
      })
    }
  const sortKey = (p.layout === 'timeline' ? 'date' : p.sort) + Number(p.ascending)
  const ranks = new Map(lib.order[sortKey].map((id, i) => [id, i]))
  return cards.sort((a, b) => {
    const x = a.item
    const y = b.item
    if (scope && p.layout !== 'timeline' && p.sort === 'date' && !p.ascending)
      return x.rank - y.rank
    if (!scope) return ranks.get(key(x))! - ranks.get(key(y))!
    const order =
      p.layout === 'timeline' || p.sort === 'date'
        ? a.day.localeCompare(b.day)
        : p.sort === 'title'
          ? title(x).localeCompare(title(y), 'fr', { numeric: true })
          : p.sort === 'added'
            ? x.added - y.added
            : x.modified - y.modified
    return order * (p.ascending ? 1 : -1) || key(x).localeCompare(key(y), 'fr', { numeric: true })
  })
}
