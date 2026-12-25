import { useEffect, useState } from 'react'
import { api } from '~/lib/api'
import { allTags, defaults, type Change, type Library, type Options } from '~/lib/gallery'
import { Display, Tags } from './forms'

export function Bulk({ ids, lib, act }: { ids: string[]; lib: Library; act: Change }) {
  const [field, set] = useState('addTags')
  const [tags, update] = useState<string[]>([])
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        const value = new FormData(e.currentTarget).get('value')
        if (field === 'trash' && !confirm('Mettre ' + ids.length + ' dessin(s) à la corbeille ?'))
          return
        void act(field === 'trash' ? 'trash' : 'edit', {
          ids,
          [field]: field.endsWith('Tags')
            ? tags
            : ['is_public', 'favorite'].includes(field)
              ? value === 'yes'
              : value,
        })
      }}
    >
      <h2>{ids.length} dessin(s)</h2>
      <select aria-label="Action" value={field} onChange={(e) => set(e.target.value)}>
        {Object.entries({
          addTags: 'Ajouter des tags',
          removeTags: 'Retirer des tags propres',
          medium: 'Support',
          drawn_on: 'Réalisation',
          is_public: 'Visibilité',
          favorite: 'Favori',
          group_id: 'Déplacer',
          newGroup: 'Nouveau groupe',
          trash: 'Mettre à la corbeille',
        }).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
      {field.endsWith('Tags') ? (
        <Tags values={tags} set={update} suggestions={allTags([...lib.groups, ...lib.drawings])} />
      ) : field === 'drawn_on' ? (
        <input required type="date" name="value" />
      ) : field === 'newGroup' ? (
        <input name="value" placeholder="Titre du groupe" required />
      ) : field === 'trash' ? null : (
        <select key={field} name="value">
          {field === 'group_id' ? (
            <>
              <option value="">Aucun groupe</option>
              {lib.groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </>
          ) : field === 'medium' ? (
            <>
              <option value="paper">Papier</option>
              <option value="digital">Numérique</option>
            </>
          ) : (
            <>
              <option value="no">{field === 'favorite' ? 'Retirer' : 'Privé'}</option>
              <option value="yes">{field === 'favorite' ? 'Ajouter' : 'Public'}</option>
            </>
          )}
        </select>
      )}
      <button className="primary">Appliquer</button>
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
  lib,
  act,
  options,
  open,
}: {
  lib: Library
  act: Change
  options: Options
  open: (name: string) => void
}) {
  const [values, set] = useState(lib.settings)
  const [storage, save] = useState<{ originals: number; previews: number }>()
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
              <input
                aria-label="Mot de passe actuel"
                type="password"
                autoComplete="current-password"
                name="current"
                required
                placeholder="Mot de passe actuel"
              />
              <input
                name={kind}
                type={kind}
                minLength={i ? 10 : undefined}
                autoComplete={i ? 'new-password' : 'email'}
                placeholder={
                  i ? 'Nouveau mot de passe (10 caractères minimum)' : 'Nouvelle adresse e-mail'
                }
                required
              />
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
