import { ownerId } from '#services/portfolio'
import { themes } from '#services/themes'
import db from '@adonisjs/lucid/services/db'
import {
  check,
  covers,
  expired,
  identifier,
  metadata,
  Problem,
  serialize,
  tags,
  type Tx,
} from '#services/gallery'
import { purge } from '#services/lifecycle'

type Input = Record<string, unknown>
async function published(trx: Tx) {
  // Inclut la publication différée de fichiers dont les aperçus ne sont pas encore prêts.
  const { rows } = await trx.rawQuery(
    `select d.id,d.title from drawings d left join collections c on c.id=d.group_id
    where d.owner_id=? and d.deleted_at is null and d.replacement_for is null and d.is_public and (d.group_id is null or c.is_public) order by d.id`,
    [ownerId()]
  )
  return rows as { id: string; title: string | null }[]
}
function preferences(data: Input) {
  const out: Input = {}
  for (const key of ['indexing', 'publicDrawing', 'publicGroup']) {
    if (key in data) {
      check(typeof data[key] === 'boolean')
      out[key] = data[key]
    }
  }
  if ('theme' in data) {
    check(
      themes.some((t) => t.id === data.theme),
      'Thème inconnu.'
    )
    out.theme = data.theme
  }
  if (data.medium) {
    check(['paper', 'digital'].includes(String(data.medium)))
    out.medium = data.medium
  }
  for (const name of ['visitor', 'owner']) {
    if (!data[name]) continue
    const values = data[name] as Input
    const result: Input = {}
    for (const [key, allowed] of Object.entries({
      layout: ['grid', 'mosaic', 'carousel', 'timeline'],
      size: ['small', 'medium', 'large'],
      sort: ['date', 'added', 'modified', 'title'],
    })) {
      check(allowed.includes(String(values[key])))
      result[key] = String(values[key])
    }
    for (const key of ['ascending', 'grouped', 'titles', 'dates', 'labels'])
      result[key] = values[key] === true
    out[name] = result
  }
  return out
}
async function groupChange(trx: Tx, action: string, b: Input) {
  if (action === 'create') {
    const values = metadata(b, true)
    check(values.title, 'Titre obligatoire.')
    if (b.key) {
      const prior = await trx
        .from('collections')
        .where('owner_id', ownerId())
        .where('request_id', String(b.key))
        .first()
      if (prior) return prior.id
    }
    const [row] = await trx
      .table('collections')
      .insert({ ...values, owner_id: ownerId(), request_id: b.key || null })
      .returning('id')
    return row.id
  }
  const id = identifier(b.id)
  const group = trx.from('collections').where('owner_id', ownerId()).where('id', id)
  check(await group.clone().first(), 'Groupe introuvable.', 404)
  const members = trx.from('drawings').where('group_id', id).whereNull('deleted_at')
  if (action === 'deleteGroup') {
    const all = await members.clone().orderBy('id')
    const ids = all.map((d) => d.id)
    check(
      JSON.stringify(ids) === JSON.stringify(b.ids),
      'Contenu du groupe modifié. Actualisez la galerie.',
      409
    )
    await blockReplacement(trx, ids)
    await members.update({ deleted_at: trx.raw('now()'), is_public: false })
    await group.delete()
  } else if (action === 'reorder') {
    const ids = Array.isArray(b.ids) ? b.ids.map(identifier) : []
    const current = await members.select('id')
    check(
      new Set(ids).size === ids.length &&
        current.length === ids.length &&
        current.every((d) => ids.includes(d.id)),
      'Ordre incomplet.',
      409
    )
    await trx.rawQuery(
      'update drawings set position=array_position(?::bigint[],id) where group_id=? and deleted_at is null',
      [ids, id]
    )
  } else {
    const values = metadata(b, true)
    if (b.cover) {
      check(await members.where('id', identifier(b.cover)).first())
      values.cover = b.cover
    }
    await group.update({ ...values, updated_at: trx.raw('now()') })
  }
  return id
}
async function blockReplacement(trx: Tx, ids: string[]) {
  const busy = await trx.from('drawings').whereIn('replacement_for', ids).first()
  check(
    !busy,
    'Remplacement en cours sur le dessin n°' + busy?.replacement_for + '. Réessayez après sa fin.',
    409
  )
}
async function tagChange(trx: Tx, b: Input) {
  const [from] = tags([b.from])
  const [to] = b.to ? tags([b.to]) : []
  check(from && from !== to, 'Tag invalide.')
  for (const table of ['drawings', 'collections']) {
    const rows = await trx
      .from(table)
      .where('owner_id', ownerId())
      .whereRaw('? = ANY(tags)', [from])
    for (const row of rows) {
      const next = row.tags.filter((t: string) => t !== from)
      if (to && !next.includes(to)) next.push(to)
      await trx
        .from(table)
        .where('id', row.id)
        .update({ tags: next, updated_at: trx.raw('now()') })
    }
  }
}
async function edit(trx: Tx, action: string, b: Input) {
  if (action === 'settings') {
    const settings = preferences(b)
    await trx
      .from('owners')
      .where('id', ownerId())
      .update({ settings: trx.raw('settings || ?::jsonb', [JSON.stringify(settings)]) })
    return
  }
  if (action === 'tag') return tagChange(trx, b)
  if (['group', 'create', 'deleteGroup', 'reorder'].includes(action))
    return groupChange(trx, action, b)
  check(Array.isArray(b.ids) && b.ids.length)
  const ids = b.ids.map(identifier)
  const rows = trx
    .from('drawings')
    .where('owner_id', ownerId())
    .whereIn('id', ids)
    .whereNull('replacement_for')
  if (action === 'purge') {
    check(b.confirmed === true)
    check((await purge(trx, ids, ownerId())) === ids.length, 'Sélection modifiée.', 409)
    return
  }
  if (action === 'restore') rows.whereNotNull('deleted_at').whereRaw('NOT (' + expired + ')')
  else rows.whereNull('deleted_at')
  const targets = await rows.clone().orderBy('position').orderBy('id').forUpdate()
  check(targets.length === ids.length, 'Sélection modifiée ou expirée.', 409)
  if (action === 'trash') {
    await blockReplacement(trx, ids)
    await rows.update({ deleted_at: trx.raw('now()'), is_public: false })
  } else if (action === 'retry') {
    await trx
      .from('file_jobs')
      .whereIn(
        'file_id',
        targets.map((d) => d.source_id)
      )
      .where('state', 'failed')
      .update({ state: 'pending', attempts: 0, retry_at: null, claimed_at: null })
  } else {
    check(action === 'edit' || action === 'restore')
    const patch: Input = action === 'restore' ? { deleted_at: null, is_public: false } : metadata(b)
    if (action === 'edit' && b.newGroup) {
      patch.group_id = await groupChange(trx, 'create', { title: b.newGroup })
    }
    if (patch.group_id)
      check(
        await trx
          .from('collections')
          .where('owner_id', ownerId())
          .where('id', String(patch.group_id))
          .first(),
        'Groupe introuvable.',
        409
      )
    for (const d of targets) {
      const values: Input = { ...patch, updated_at: trx.raw('now()') }
      if (action === 'restore' || ('group_id' in patch && patch.group_id !== d.group_id))
        values.position = trx.raw('(select coalesce(max(position),0)+1 from drawings)')
      if (b.addTags) values.tags = tags([...d.tags, ...tags(b.addTags)])
      if (b.removeTags) {
        const removed = tags(b.removeTags)
        values.tags = ((values.tags ?? d.tags) as string[]).filter((t) => !removed.includes(t))
      }
      await trx.from('drawings').where('id', d.id).update(values)
    }
  }
}
export async function change(action: string, b: Input) {
  return db.transaction(async (trx) => {
    await serialize(trx)
    const before = await published(trx)
    const previous = new Set(before.map((d) => d.id))
    const id = await edit(trx, action, b)
    await covers(trx)
    const after = await published(trx)
    const added = after.filter((d) => !previous.has(d.id))
    if ((added.length || b.publication) && JSON.stringify(added) !== JSON.stringify(b.publication))
      throw new Problem(409, 'Confirmer la mise en ligne', added)
    return { ok: true, id }
  })
}
