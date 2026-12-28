import { useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus } from 'lucide-react'
import { api } from '~/lib/api'
import { today, type Library } from '~/lib/gallery'
import { FieldsForm, type Fields } from './forms'

type Entry = {
  file: File
  key: string
  url: string
  fields: Fields
  added: string[]
  removed: string[]
  state: string
  id?: string
  trash?: boolean
  error?: string
}
type Batch = {
  confirmed: string[]
  entries: Entry[]
  group?: Fields
  key: string
  groupId?: string
}
function entry(file: File): Entry {
  return {
    file,
    key: crypto.randomUUID(),
    url: URL.createObjectURL(file),
    fields: {},
    added: [],
    removed: [],
    state: 'En attente',
  }
}
function resolve(common: Fields, e: Entry) {
  return {
    ...common,
    ...e.fields,
    tags: [...new Set([...(common.tags || []).filter((t) => !e.removed.includes(t)), ...e.added])],
  }
}
export function ImportForm({
  lib,
  files,
  submit,
  groupId,
}: {
  lib: Library
  files: File[]
  submit: (batch: Batch) => void
  groupId: string
}) {
  const [entries, setEntries] = useState(() => files.map(entry))
  const [index, focus] = useState(-1)
  const [dest, select] = useState(groupId)
  const [group, changeGroup] = useState<Fields>({ is_public: lib.settings.publicGroup })
  const [common, setCommon] = useState<Fields>({
    medium: lib.settings.medium || 'digital',
    drawn_on: today(),
    is_public: lib.settings.publicDrawing,
  })
  const current = entries[index]
  function choose(list: FileList | null) {
    if (!list?.length) return
    if (list.length > lib.limit) return alert('Maximum ' + lib.limit + ' fichiers.')
    entries.forEach((e) => URL.revokeObjectURL(e.url))
    setEntries(Array.from(list, entry))
    setCommon({ ...common, drawn_on: today() })
    focus(-1)
  }
  function patch(x: Fields) {
    if (!current) {
      setCommon({ ...common, ...x })
      return
    }
    const updated = { ...current, fields: { ...current.fields, ...x } }
    if (x.tags) {
      updated.added = x.tags.filter((t) => !common.tags?.includes(t))
      updated.removed = (common.tags || []).filter((t) => !x.tags?.includes(t))
      delete updated.fields.tags
    }
    setEntries(entries.map((e) => (e === current ? updated : e)))
  }
  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault()
        const prepared = entries.map((e) => ({ ...e, fields: resolve(common, e) }))
        const publishing = prepared.filter(
          (e) =>
            e.fields.is_public &&
            (!dest || (dest === 'new' ? group : lib.groups.find((g) => g.id === dest))?.is_public)
        )
        if (
          publishing.length &&
          !confirm(
            'Publier ' +
              publishing.length +
              ' dessin(s) après traitement ?\n' +
              publishing.map((e) => e.fields.title || e.file.name).join('\n')
          )
        )
          return
        submit({
          confirmed: publishing.map((e) => e.key),
          entries: prepared,
          key: crypto.randomUUID(),
          group: dest === 'new' ? group : undefined,
          groupId: dest === 'new' ? '' : dest,
        })
      }}
    >
      <h2>Ajouter des dessins</h2>
      <div className="row">
        <label className="pick">
          <ImagePlus />
          Choisir des images
          <input
            className="sr-only"
            type="file"
            accept="image/*,.heic,.heif,.tiff"
            multiple
            onChange={(e) => choose(e.target.files)}
          />
        </label>
        <label className="pick">
          <Camera />
          Photo
          <input
            className="sr-only"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => choose(e.target.files)}
          />
        </label>
      </div>
      {entries.length > 0 && (
        <>
          <label>
            Destination
            <select value={dest} onChange={(e) => select(e.target.value)}>
              <option value="">Dessins indépendants</option>
              <option value="new">Nouveau groupe</option>
              {lib.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
          {dest === 'new' && (
            <fieldset>
              <legend>Groupe</legend>
              <FieldsForm
                value={group}
                patch={(x) => changeGroup({ ...group, ...x })}
                group
                lib={lib}
              />
            </fieldset>
          )}
          <div className="strip">
            {entries.length > 1 && (
              <button type="button" className={!current ? 'active' : ''} onClick={() => focus(-1)}>
                Lot · {entries.length}
              </button>
            )}
            {entries.map((e, i) => (
              <button
                type="button"
                key={e.key}
                className={index === i ? 'active' : ''}
                onClick={() => focus(i)}
              >
                <img alt={e.file.name} src={e.url} />
                {i + 1}
              </button>
            ))}
          </div>
          <strong>
            {current?.file.name ||
              (entries.length === 1 ? entries[0].file.name : 'Valeurs communes')}
          </strong>
          <FieldsForm
            individual
            common={!current && entries.length > 1}
            lib={lib}
            value={current ? resolve(common, current) : common}
            patch={patch}
          />
          {current && entries.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setEntries(
                  entries.map((e) =>
                    e === current
                      ? { ...e, fields: { title: e.fields.title }, added: [], removed: [] }
                      : e
                  )
                )
              }
            >
              Rétablir les valeurs communes
            </button>
          )}
          <button className="primary sticky bottom-0">Enregistrer</button>
        </>
      )}
    </form>
  )
}
export function useTransfers(refresh: () => Promise<void>) {
  const [batch, set] = useState<Batch>()
  const busy = useRef(false)
  const [running, mark] = useState(false)
  const [notice, notify] = useState('')
  async function run(b: Batch, only?: Entry) {
    if (busy.current) return
    busy.current = true
    mark(true)
    notify('')
    const update = () => set({ ...b })
    update()
    try {
      const pending = only
        ? [only]
        : b.entries.filter((e) => ['En attente', 'Interrompu'].includes(e.state))
      if (!pending.length) return
      await api('/gestion/reservations', {
        files: pending.map((e) => ({ key: e.key, size: e.file.size })),
      })
      if (b.group && !b.groupId) {
        const group = await api('/gestion/actions/create', { ...b.group, key: b.key })
        b.groupId = group.id
      }
      for (const e of b.entries) {
        if (only ? e !== only : !['En attente', 'Interrompu'].includes(e.state)) continue
        if (!navigator.onLine) {
          notify('Hors ligne · gardez cette page ouverte.')
          break
        }
        e.state = 'Envoi…'
        update()
        try {
          const result = await api(
            '/gestion/dessins',
            {
              ...e.fields,
              key: e.key,
              count: b.entries.length,
              group_id: b.groupId,
              confirmed: b.confirmed.includes(e.key),
            },
            e.file
          )
          e.id = result.id
          e.trash = result.trashed
          e.state = result.status === 'created' ? 'Enregistré' : 'Doublon'
        } catch (error) {
          e.error = String(error)
          e.state = error instanceof TypeError ? 'Interrompu' : 'Erreur'
        }
        update()
        await refresh()
        if (e.state === 'Interrompu') break
      }
    } catch (error) {
      notify(String(error))
    } finally {
      busy.current = false
      mark(false)
      update()
    }
  }
  useEffect(() => {
    if (!batch) return
    const resume = () => {
      void run(batch)
    }
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('online', resume)
    if (batch.entries.some((e) => ['En attente', 'Envoi…', 'Interrompu'].includes(e.state)))
      window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('online', resume)
      window.removeEventListener('beforeunload', warn)
    }
  })
  const entries = batch?.entries || []
  const waiting = entries.filter((e) => ['En attente', 'Envoi…', 'Interrompu'].includes(e.state))
  const errors = entries.filter((e) => e.state === 'Erreur').length
  const duplicates = entries.filter((e) => e.state === 'Doublon').length
  return {
    start: run,
    busy: running || !!waiting.length,
    waiting,
    progress: batch && (
      <details
        className="progress"
        open={!!errors || !!notice || !!duplicates || entries.some((e) => e.state === 'Interrompu')}
      >
        <summary>
          {running || waiting.length
            ? 'Transfert ' +
              (entries.length - waiting.length) +
              ' / ' +
              entries.length +
              ' · gardez cette page ouverte'
            : 'Transfert terminé · ' +
              (entries.length - duplicates - errors) +
              ' enregistré(s), ' +
              duplicates +
              ' doublon(s), ' +
              errors +
              ' erreur(s)'}{' '}
          {notice}
        </summary>
        {entries.map((e) => (
          <div key={e.key} className="row">
            {e.file.name} · {e.state}
            {e.state === 'Doublon' && (
              <a href={e.trash ? '#trash' : '#d' + e.id}>
                {e.trash ? 'Voir dans la corbeille' : 'Voir le dessin'}
              </a>
            )}
            {['Erreur', 'Interrompu'].includes(e.state) && (
              <button disabled={running} onClick={() => run(batch, e)}>
                Réessayer · {e.error}
              </button>
            )}
          </div>
        ))}
        {!running && !!waiting.length && <button onClick={() => run(batch)}>Reprendre</button>}
        {!running && (
          <button
            onClick={() => {
              if (waiting.length && !confirm('Abandonner les envois restants ?')) return
              if (waiting.length)
                void api('/gestion/reservations/liberer', {
                  keys: waiting.map((e) => e.key),
                }).catch(() => {})
              entries.forEach((e) => URL.revokeObjectURL(e.url))
              set(undefined)
            }}
          >
            Fermer le bilan
          </button>
        )}
      </details>
    ),
  }
}
