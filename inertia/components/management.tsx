import { Password } from '~/components/password'
import { useEffect, useState } from 'react'
import { api } from '~/lib/api'
import { allTags, defaults, type Change, type Library, type Options } from '~/lib/gallery'
import { Display, Tags } from './forms'

export function Bulk({ ids, lib, act }: { ids: string[]; lib: Library; act: Change }) {
  const [addTags, add] = useState<string[]>([])
  const [removeTags, remove] = useState<string[]>([])
  const [group, setGroup] = useState('')
  const [busy, setBusy] = useState(false)
  const suggestions = allTags(lib.drawings.filter((d) => ids.includes(d.id)))
  const unchanged = <option value="">Ne pas modifier</option>
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault()
        const patch: Record<string, unknown> = {}
        for (const [name, value] of new FormData(e.currentTarget)) {
          if (!value || (name === 'group_id' && value === 'new')) continue
          patch[name] = ['favorite', 'is_public'].includes(name)
            ? value === 'yes'
            : name === 'group_id' && value === 'none'
              ? null
              : value
        }
        if (addTags.length) patch.addTags = addTags
        if (removeTags.length) patch.removeTags = removeTags
        if (!Object.keys(patch)) return
        setBusy(true)
        try {
          await act('edit', { ids, ...patch })
        } finally {
          setBusy(false)
        }
      }}
    >
      <h2>
        Modifier {ids.length} dessin{ids.length > 1 ? 's' : ''}
      </h2>
      <label>
        Support
        <select name="medium">
          {unchanged}
          <option value="paper">Papier</option>
          <option value="digital">Numérique</option>
        </select>
      </label>
      <label>
        Date de réalisation
        <input name="drawn_on" type="date" />
      </label>
      <small>Laisser la date vide pour conserver les dates actuelles.</small>
      <label>
        Visibilité
        <select name="is_public">
          {unchanged}
          <option value="yes">Public</option>
          <option value="no">Privé</option>
        </select>
      </label>
      <label>
        Favori
        <select name="favorite">
          {unchanged}
          <option value="yes">Ajouter</option>
          <option value="no">Retirer</option>
        </select>
      </label>
      <label>
        Groupe
        <select name="group_id" value={group} onChange={(e) => setGroup(e.target.value)}>
          {unchanged}
          <option value="none">Aucun groupe</option>
          <option value="new">Nouveau groupe</option>
          {lib.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
      </label>
      {group === 'new' && <input name="newGroup" required placeholder="Titre du groupe" />}
      <fieldset>
        <legend>Ajouter des tags</legend>
        <Tags values={addTags} set={add} suggestions={allTags([...lib.groups, ...lib.drawings])} />
      </fieldset>
      <fieldset>
        <legend>Retirer des tags propres</legend>
        <Tags label="Tag à retirer" values={removeTags} set={remove} suggestions={suggestions} />
      </fieldset>
      <button className="primary" disabled={busy}>
        {ids.length === 1 ? 'Appliquer au dessin' : 'Appliquer aux ' + ids.length + ' dessins'}
      </button>
    </form>
  )
}
export function TagAdmin({ lib, act }: { lib: Library; act: Change }) {
  const items = [...lib.drawings, ...lib.groups]
  const tags = allTags(items)
  return (
    <div className="stack">
      <h2>Tags</h2>
      <p>Utilisations directes, corbeille comprise</p>
      {!tags.length && 'Aucun tag'}
      {tags.map((from) => (
        <div key={from} className="row">
          <strong className="grow">
            {from} · {items.filter((i) => i.tags.includes(from)).length}
          </strong>
          <button
            onClick={() => {
              const to = prompt('Nouveau nom ou tag de destination', from)
                ?.toLowerCase()
                .trim()
                .replace(/\s+/g, ' ')
              if (
                to &&
                from !== to &&
                confirm(
                  (tags.includes(to) ? 'Fusionner avec ' : 'Renommer en ') + to + ' partout ?'
                )
              )
                void act('tag', { from, to })
            }}
          >
            Renommer / fusionner
          </button>
          <button
            onClick={() => {
              if (confirm('Supprimer « ' + from + ' » partout ?')) void act('tag', { from })
            }}
          >
            Supprimer
          </button>
        </div>
      ))}
    </div>
  )
}
export function SettingsPanel({
  preview,
  lib,
  act,
  options,
  open,
}: {
  lib: Library
  act: Change
  preview: (id: string) => void
  options: Options
  open: (name: string) => void
}) {
  const [values, set] = useState(lib.settings)
  const [storage, save] = useState<{ originals: number; previews: number; available: number }>()
  const [message, tell] = useState('')
  useEffect(() => {
    api('/gestion/stockage')
      .then(save)
      .catch((e) => tell(String(e)))
  }, [])
  const mb = (n: number) => (n / 1e6).toLocaleString('fr', { maximumFractionDigits: 2 }) + ' Mo'
  return (
    <div className="stack">
      <h2>Réglages</h2>
      <div className="row">
        <button onClick={() => open('tags')}>Tags</button>
        <button onClick={() => open('trash')}>Corbeille</button>
      </div>
      <h3>Apparence</h3>
      {(['dark', 'light'] as const).map((mode) => (
        <section key={mode}>
          <h4>{mode === 'dark' ? 'Sombres' : 'Clairs'}</h4>
          <div className="theme-grid">
            {lib.themes
              .filter((t) => t.mode === mode)
              .map((t) => {
                const active = (values.theme || 'yoru') === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-current={active}
                    onClick={() => preview(t.id)}
                  >
                    <img src={t.thumbnail} alt="" width="320" height="144" />
                    <strong>{t.name}</strong>
                    <small>{active ? 'Actif · Aperçu' : 'Aperçu'}</small>
                  </button>
                )
              })}
          </div>
        </section>
      ))}
      <h3>Nouveaux dessins</h3>
      <select
        aria-label="Support initial"
        value={values.medium || 'digital'}
        onChange={(e) => set({ ...values, medium: e.target.value })}
      >
        <option value="digital">Numérique</option>
        <option value="paper">Papier</option>
      </select>
      {(['publicDrawing', 'publicGroup', 'indexing'] as const).map((field, i) => (
        <label key={field}>
          <input
            type="checkbox"
            checked={!!values[field]}
            onChange={(e) => set({ ...values, [field]: e.target.checked })}
          />
          {
            [
              'Nouveaux dessins publics',
              'Nouveaux groupes publics',
              'Autoriser le référencement par les moteurs de recherche',
            ][i]
          }
        </label>
      ))}
      <h3>Accueil des visiteurs</h3>
      <Display
        options={values.visitor || defaults}
        set={(visitor) => set({ ...values, visitor })}
      />
      <button className="primary" onClick={() => act('settings', { ...values, owner: options })}>
        Enregistrer les réglages
      </button>
      <h3>Stockage</h3>
      <p>{lib.drawings.length} dessins, corbeille comprise</p>
      {storage && (
        <p>
          {mb(storage.originals + storage.previews)} utilisés · originaux {mb(storage.originals)} ·
          aperçus {mb(storage.previews)}
          <br />
          Espace global disponible · {mb(storage.available)}
        </p>
      )}
      <h3>Compte</h3>
      {['email', 'password', 'logout'].map((kind, i) => (
        <form
          key={kind}
          className="stack"
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            try {
              const r = await api('/gestion/compte/' + kind, Object.fromEntries(new FormData(form)))
              tell(r.message)
              form.reset()
              if (kind === 'logout') location.assign('/login')
            } catch (error) {
              tell(String(error))
            }
          }}
        >
          {i < 2 && (
            <>
              <Password
                aria-label="Mot de passe actuel"

                autoComplete="current-password"
                name="current"
                required
                placeholder="Mot de passe actuel"
              />
              {i ? (
                <Password
                  name="password"
                  minLength={10}
                  required
                  autoComplete="new-password"
                  placeholder="Nouveau mot de passe (10 caractères minimum)"
                />
              ) : (
                <input
                  name={kind}
                  type="email"

                  autoComplete="email"
                  placeholder="Nouvelle adresse e-mail"
                  required
                />
              )}
            </>
          )}
          <button>
            {
              [
                'Confirmer la nouvelle adresse',
                'Modifier mon mot de passe',
                'Déconnecter tous les appareils',
              ][i]
            }
          </button>
        </form>
      ))}
      <p role="status">{message}</p>
    </div>
  )
}
