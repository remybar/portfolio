import { useId, useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import {
  allTags,
  defaults,
  type Item,
  type Library,
  type Options,
  type Change,
  type Filters,
} from '~/lib/gallery'
export function Dialog({
  children,
  close,
  wide = false,
}: {
  children: ReactNode
  close: () => void
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const modal = ref.current!
    modal.showModal()
    return () => modal.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={'yoru ' + (wide ? 'wide' : '')}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <button className="cross" aria-label="Fermer" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  )
}
export function Tags({
  label = 'Ajouter un tag',
  values,
  set,
  suggestions,
}: {
  label?: string
  values: string[]
  set: (v: string[]) => void
  suggestions: string[]
}) {
  const suggestionsId = useId()
  const [draft, write] = useState('')
  function add(text: string) {
    const next = text
      .split(',')
      .map((t) => t.toLowerCase().trim().replace(/\s+/g, ' '))
      .filter(Boolean)
    if (next.length) set([...new Set([...values, ...next])])
    write('')
  }
  return (
    <div className="chips">
      {values.map((t) => (
        <button
          type="button"
          className="chip"
          key={t}
          onClick={() => set(values.filter((x) => x !== t))}
        >
          {t} ×
        </button>
      ))}
      <input
        aria-label={label}
        placeholder={label}
        list={suggestionsId}
        value={draft}
        onBlur={() => add(draft)}
        onKeyDown={(e) => {
          if (['Enter', ','].includes(e.key)) {
            e.preventDefault()
            add(draft)
          }
        }}
        onChange={(e) => write(e.target.value)}
      />
      <datalist id={suggestionsId}>
        {suggestions.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </datalist>
    </div>
  )
}
export type Fields = Partial<
  Pick<
    Item,
    | 'medium'
    | 'title'
    | 'description'
    | 'group_id'
    | 'tags'
    | 'drawn_on'
    | 'favorite'
    | 'is_public'
    | 'pinned'
  >
>
export function FieldsForm({
  value: v,
  patch,
  lib,
  group = false,
  common = false,
  individual = false,
}: {
  value: Fields
  patch: (x: Fields) => void
  lib: Library
  group?: boolean
  common?: boolean
  individual?: boolean
}) {
  return (
    <div className="stack">
      {!common && (
        <label>
          Titre
          <input
            maxLength={200}
            required={group}
            value={v.title || ''}
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
      )}
      {!group && (
        <div className="row">
          <label>
            Réalisation
            <input
              type="date"
              required
              value={v.drawn_on || ''}
              onChange={(e) => patch({ drawn_on: e.target.value })}
            />
          </label>
          <label>
            Support
            <select
              aria-label="Support"
              value={v.medium}
              onChange={(e) => patch({ medium: e.target.value })}
            >
              <option value="digital">Numérique</option>
              <option value="paper">Papier</option>
            </select>
          </label>
        </div>
      )}
      <label>
        Description
        <textarea
          maxLength={5000}
          value={v.description || ''}
          onChange={(e) => patch({ description: e.target.value })}
        />
      </label>
      <Tags
        values={v.tags || []}
        suggestions={allTags([...lib.drawings, ...lib.groups])}
        set={(tags) => patch({ tags })}
      />
      {!group && !common && !individual && (
        <label>
          Groupe
          <select value={v.group_id || ''} onChange={(e) => patch({ group_id: e.target.value })}>
            <option value="">Aucun</option>
            {lib.groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="row">
        {(['is_public', 'favorite', 'pinned'] as const).map((field, i) =>
          i && (individual || common) ? null : (
            <label key={field}>
              <input
                type="checkbox"
                checked={!!v[field]}
                onChange={(e) => patch({ [field]: e.target.checked })}
              />
              {['Public', 'Favori', 'Épinglé'][i]}
            </label>
          )
        )}
      </div>
    </div>
  )
}
export function Edit({ item, lib, act }: { item: Item | null; lib: Library; act: Change }) {
  const group = !item?.medium
  const [v, set] = useState<Fields>(item || { is_public: lib.settings.publicGroup })
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        void act(item ? (group ? 'group' : 'edit') : 'create', { ...v, ids: item ? [item.id] : [] })
      }}
    >
      <h2>{item ? 'Modifier' : 'Nouveau groupe'}</h2>
      <FieldsForm lib={lib} group={group} value={v} patch={(x) => set({ ...v, ...x })} />
      <button className="primary">Enregistrer</button>
    </form>
  )
}
export function Display({ options: p, set }: { options: Options; set: (o: Options) => void }) {
  return (
    <div className="stack">
      <div className="row">
        <label>
          Disposition
          <select value={p.layout} onChange={(e) => set({ ...p, layout: e.target.value })}>
            {['mosaic', 'grid', 'carousel', 'timeline'].map((l, i) => (
              <option key={l} value={l}>
                {['Mosaïque', 'Grille', 'Carrousel', 'Chronologie'][i]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Miniatures
          <select value={p.size} onChange={(e) => set({ ...p, size: e.target.value })}>
            <option value="small">Petites</option>
            <option value="medium">Moyennes</option>
            <option value="large">Grandes</option>
          </select>
        </label>
      </div>
      <div className="row">
        {(['grouped', 'titles', 'dates', 'labels'] as const).map((field, i) => (
          <label key={field}>
            <input
              type="checkbox"
              checked={p[field]}
              onChange={(e) => set({ ...p, [field]: e.target.checked })}
            />
            {['Grouper', 'Titres', 'Dates', 'Tags'][i]}
          </label>
        ))}
      </div>
      <Sort options={p} set={set} />
      <button onClick={() => set(defaults)}>Affichage initial</button>
    </div>
  )
}
export function Sort({ options: p, set }: { options: Options; set: (o: Options) => void }) {
  return (
    <select
      aria-label="Tri"
      value={p.sort + Number(p.ascending)}
      onChange={(e) =>
        set({ ...p, sort: e.target.value.slice(0, -1), ascending: e.target.value.endsWith('1') })
      }
    >
      {['date', 'added', 'modified', 'title'].flatMap((t, i) =>
        [0, 1].map((n) => (
          <option key={t + n} value={t + n}>
            {['Réalisation', 'Ajout', 'Modification', 'Titre'][i]} {n ? '↑' : '↓'}
          </option>
        ))
      )}
    </select>
  )
}
export function FilterForm({
  filters: f,
  set,
  lib,
  owner,
}: {
  filters: Filters
  set: (x: Filters) => void
  lib: Library
  owner: boolean
}) {
  return (
    <div className="stack">
      <h2>Filtres</h2>
      <Tags
        values={f.tags}
        set={(tags) => set({ ...f, tags })}
        suggestions={allTags([...lib.groups, ...lib.drawings])}
      />
      {f.tags.length > 1 && (
        <select value={Number(f.any)} onChange={(e) => set({ ...f, any: e.target.value === '1' })}>
          <option value="0">Tous les tags</option>
          <option value="1">Au moins un tag</option>
        </select>
      )}
      <div className="row">
        <label>
          Du
          <input
            type="date"
            value={f.start}
            onChange={(e) => set({ ...f, start: e.target.value })}
          />
        </label>
        <label>
          Au
          <input type="date" value={f.end} onChange={(e) => set({ ...f, end: e.target.value })} />
        </label>
      </div>
      {Object.entries({
        medium: { digital: 'Numérique', paper: 'Papier' },
        kind: { groups: 'Groupes', single: 'Dessins à plat' },
        ...(owner
          ? {
              visibility: { public: 'Public', private: 'Privé' },
              missing: { tags: 'Sans tag', description: 'Sans description', group: 'Sans groupe' },
            }
          : {}),
      }).map(([field, choices]) => (
        <select
          key={field}
          aria-label={field}
          value={String(f[field as keyof Filters])}
          onChange={(e) => set({ ...f, [field]: e.target.value })}
        >
          <option value="">
            {
              {
                medium: 'Tous les supports',
                kind: 'Tous les résultats',
                visibility: 'Toute visibilité',
                missing: 'Tous les champs',
              }[field]
            }
          </option>
          {Object.entries(choices).map(([k, v]) => (
            <option value={k} key={k}>
              {v}
            </option>
          ))}
        </select>
      ))}
      {owner && (
        <label>
          <input
            type="checkbox"
            checked={f.favorites}
            onChange={(e) => set({ ...f, favorites: e.target.checked })}
          />
          Favoris
        </label>
      )}
    </div>
  )
}
