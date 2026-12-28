import { useCallback, useEffect, useRef, useState } from 'react'
import {
  MoonStar,
  LayoutGrid,
  Folder,
  Heart,
  Tags,
  Trash2,
  Eye,
  SlidersVertical,
  LogOut,
  LogIn,
  Plus,
  Search,
  SlidersHorizontal,
  Layers,
  Columns3,
  GalleryHorizontal,
  CalendarDays,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Menu,
  Settings2,
  ArrowLeft,
  GripVertical,
  ListChecks,
} from 'lucide-react'
import { api } from '~/lib/api'
import {
  allTags,
  date,
  defaults,
  empty,
  image,
  key,
  path,
  results,
  statusLabel,
  title,
  type Card,
  type Item,
  type Library,
  type Options,
} from '~/lib/gallery'
import { Dialog, Edit, Display, FilterForm, Sort } from '~/components/forms'
import { ImportForm, useTransfers } from '~/components/imports'
import { Bulk, SettingsPanel, TagAdmin } from '~/components/management'
import { Viewer } from '~/components/viewer'

function filterLabel(value: unknown) {
  const names: Record<string, string> = {
    true: 'Favoris',
    paper: 'Papier',
    digital: 'Numérique',
    groups: 'Groupes',
    single: 'Dessins à plat',
    public: 'Public',
    private: 'Privé',
    tags: 'Sans tag',
    group: 'Sans groupe',
    description: 'Sans description',
  }
  return Array.isArray(value) ? value.join(' · ') : names[String(value)] || String(value)
}
function initialRoute(owner: boolean) {
  if (owner) return location.hash.slice(1)
  const [, section, id] = location.pathname.split('/')
  return id ? (section === 'groupes' ? 'g' : 'd') + id : ''
}
function stored<T>(keyName: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(keyName) || 'null') ?? fallback
  } catch {
    return fallback
  }
}
export default function Gallery({
  owner,
  initial,
  logoutToken,
  logoutExpired,
}: {
  owner: boolean
  initial: Library
  logoutToken?: string
  logoutExpired?: boolean
}) {
  const [lib, setLib] = useState(initial)
  const [panel, open] = useState('')
  const [route, setRoute] = useState(() => initialRoute(owner))
  const [scope, setScope] = useState(() => (route.startsWith('g') ? route.slice(1) : ''))
  const [trash, bin] = useState(route === 'trash')
  const [files, drop] = useState<File[]>([])
  const [error, warn] = useState(
    logoutExpired ? 'Session actualisée. Relancez la déconnexion.' : ''
  )
  const [collapsed, fold] = useState(() => stored('rail', true))
  const [filters, filter] = useState(empty)
  const [options, setOptions] = useState<Options>(() =>
    owner ? lib.settings.owner || defaults : stored('visitor', lib.settings.visitor || defaults)
  )
  const [selected, setSelection] = useState<string[] | null>(null)
  const [preview, setPreview] = useState('')
  const theme = preview || lib.settings.theme || 'yoru'
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
  const [review, setReview] = useState(false)
  const anchor = useRef('')
  const hold = useRef<number | undefined>(undefined)
  const held = useRef(false)
  function select(ids: string[] | null) {
    setSelection(ids)
    if (!ids) {
      setReview(false)
      anchor.current = ''
    }
  }
  function include(ids: string[]) {
    select([...new Set([...(selected || []), ...ids])])
  }
  const [fullscreen, expand] = useState(false)
  const [count, more] = useState(30)
  const [slide, show] = useState(0)
  const [reorder, arrange] = useState(false)
  const [failed, fail] = useState<string[]>([])
  const sentinel = useRef<HTMLDivElement>(null)
  const previous = useRef({ scope: '', scroll: 0, filters: empty, count: 30, slide: 0 })
  const seq = useRef(0)
  const refresh = useCallback(async () => {
    if (!owner) return
    const n = ++seq.current
    try {
      const data = await api('/gestion/catalogue')
      if (n === seq.current) setLib(data)
    } catch (e) {
      warn(String(e))
    }
  }, [owner])
  const transfers = useTransfers(refresh)
  const active = lib.drawings.some(
    (d) => !d.deleted_at && (d.replacing || ['pending', 'processing'].includes(d.state || ''))
  )
  useEffect(() => {
    if (!owner || !active) return
    const t = setInterval(refresh, 3000)
    return () => clearInterval(t)
  }, [owner, active, refresh])
  useEffect(() => {
    const change = () => {
      const next = initialRoute(owner)
      setRoute(next)
      open('')
      expand(false)
      if (!next.startsWith('d')) {
        setScope(next.startsWith('g') ? next.slice(1) : '')
        bin(next === 'trash')
      }
    }
    window.addEventListener('popstate', change)
    return () => window.removeEventListener('popstate', change)
  }, [owner])
  const current = lib.drawings.find((d) => 'd' + d.id === route)
  const group = lib.groups.find((g) => g.id === scope)
  const filtered = results(lib, filters, options, scope, trash)
  const available = filtered.flatMap((c) => c.members.map((m) => m.id))
  const visibleIds = new Set(available)
  const blocked = lib.drawings.find((d) => d.replacing && selected?.includes(d.id))
  const hidden = selected?.filter((id) => !visibleIds.has(id)).length || 0
  const cards =
    review && selected
      ? results(lib, { ...empty, kind: 'single' }, options, '', trash).filter((c) =>
          selected.includes(c.item.id)
        )
      : filtered
  const shown = cards.slice(0, count)
  const direct = cards.flatMap((c) => c.members)
  const neighbors = current && !direct.some((d) => d.id === current.id) ? [current] : direct
  const index = neighbors.findIndex((d) => d.id === current?.id)
  const names = allTags([...lib.drawings.filter((d) => !!d.deleted_at === trash), ...lib.groups])
  const filterOn = JSON.stringify({ ...filters, any: false }) !== JSON.stringify(empty)
  const ordered = scope
    ? lib.drawings
        .filter((d) => d.group_id === scope && !d.deleted_at)
        .sort((a, b) => a.rank - b.rank)
    : []
  useEffect(() => {
    const el = sentinel.current
    if (!el || count >= cards.length) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) more((n) => n + 30)
      },
      { rootMargin: '500px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [count, cards.length, options.layout])
  function prefs(next: Options) {
    setOptions(next)
    show(0)
    if (owner) void api('/gestion/actions/settings', { owner: next }).catch((e) => warn(String(e)))
    else localStorage.setItem('visitor', JSON.stringify(next))
  }
  function visit(item?: Item, replace = false) {
    const next = item ? key(item) : ''
    const to = owner
      ? '/gestion' + (next ? '#' + next : trash ? '#trash' : '')
      : item
        ? path(item)
        : '/'
    history[replace ? 'replaceState' : 'pushState']({}, '', to)
    setRoute(next)
    open('')
    if (item && !item.medium && item.id !== scope) {
      previous.current = { scope, scroll: window.scrollY, filters, count, slide }
      setScope(item.id)
      filter({ ...filters, kind: '' })
      show(0)
      more(30)
      window.scrollTo(0, 0)
    }
  }
  function close() {
    if (fullscreen) {
      expand(false)
      return
    }
    open('')
    if (!panel && current) visit(group, true)
  }
  function home(section = '') {
    open('')
    setRoute('')
    setScope('')
    bin(section === 'trash')
    select(null)
    arrange(false)
    filter({
      ...empty,
      kind: section === 'groups' ? 'groups' : '',
      favorites: section === 'favorites',
    })
    history.replaceState({}, '', owner ? '/gestion' + (section === 'trash' ? '#trash' : '') : '/')
    more(30)
    show(0)
    window.scrollTo(0, 0)
  }
  function back() {
    const last = previous.current
    home()
    filter(last.filters)
    more(last.count)
    show(last.slide)
    requestAnimationFrame(() => window.scrollTo(0, last.scroll))
  }
  function go(delta: number) {
    const item = neighbors[index + delta]
    if (item) {
      visit(item, true)
      if (options.layout === 'carousel')
        show(
          Math.max(
            0,
            cards.findIndex((c) => c.members.includes(item))
          )
        )
    }
  }
  async function act(action: string, data: object) {
    try {
      await api('/gestion/actions/' + action, data)
      await refresh()
      if (action === 'settings') setPreview('')
      open('')
      select(null)
      if (action === 'deleteGroup') home()
      if (['trash', 'restore', 'purge'].includes(action) && current) visit(group, true)
    } catch (e) {
      alert(String(e))
    }
  }
  function add(input: File[] = []) {
    if (transfers.busy) return warn('Un transfert est en cours.')
    if (input.length > lib.limit) return warn('Maximum ' + lib.limit + ' fichiers.')
    drop(input)
    open('add')
  }
  function toggle(id: string, range = false) {
    const order = direct.map((d) => d.id)
    const start = order.indexOf(anchor.current)
    const end = order.indexOf(id)
    if (range && start >= 0 && end >= 0)
      include(order.slice(Math.min(start, end), Math.max(start, end) + 1))
    else {
      anchor.current = id
      select(selected?.includes(id) ? selected.filter((x) => x !== id) : [...(selected || []), id])
    }
  }
  function stopHold() {
    window.clearTimeout(hold.current)
  }
  function reposition(from: number, to: number) {
    if (from < 0 || to < 0 || from === to || to >= ordered.length) return
    const ids = ordered.map((d) => d.id)
    ids.splice(to, 0, ids.splice(from, 1)[0])
    void act('reorder', { id: scope, ids })
  }
  function card(c: Card) {
    const { item: i, photo: d } = c
    const chosen = selected?.includes(i.id) && i.medium
    return (
      <article key={key(i)} className={'tile ' + (chosen ? 'chosen' : '')}>
        <button
          className="work"
          aria-label={title(i)}
          disabled={!!selected && !i.medium}
          onPointerDown={(e) => {
            held.current = false
            if (!owner || !i.medium || e.pointerType !== 'touch') return
            stopHold()
            hold.current = window.setTimeout(() => {
              held.current = true
              toggle(i.id)
            }, 500)
          }}
          onPointerUp={stopHold}
          onPointerCancel={stopHold}
          onPointerLeave={stopHold}
          onContextMenu={(e) => {
            if (owner && i.medium && (held.current || e.ctrlKey)) e.preventDefault()
          }}
          onClick={(e) => {
            if (held.current) {
              held.current = false
              return
            }
            if (owner && i.medium && (selected || e.ctrlKey || e.metaKey || e.shiftKey))
              toggle(i.id, e.shiftKey)
            else if (!selected) visit(i)
          }}
        >
          <span
            className="art"
            style={{
              aspectRatio:
                options.layout === 'grid'
                  ? '1'
                  : d?.width && d.height
                    ? d.width + '/' + d.height
                    : '4/3',
            }}
          >
            {d?.preview_key && !failed.includes(d.preview_key) ? (
              <img
                src={image(d, 600, owner)}
                alt={title(i)}
                loading="lazy"
                onError={() => fail((old) => [...old, d.preview_key!])}
              />
            ) : (
              <span>
                {d?.preview_key ? 'Aperçu indisponible' : d ? statusLabel(d) : 'Groupe vide'}
              </span>
            )}
            {!i.medium && (
              <span className="badge">
                <Layers size={17} />
                {filterOn ? c.members.length + '/' + c.total : c.total}
              </span>
            )}
          </span>
          {options.titles && <strong>{title(i)}</strong>}
          {options.dates && <small>{c.period}</small>}
          {i.group_id && !scope && (
            <small>{lib.groups.find((g) => g.id === i.group_id)?.title}</small>
          )}
          {options.labels && (
            <small>
              {allTags([i, ...lib.groups.filter((g) => g.id === i.group_id)])
                .map((t) => '#' + t)
                .join(' ')}
            </small>
          )}
          {owner && d && (d.replacing || d.replacement_error) && <small>{statusLabel(d)}</small>}
        </button>
        {owner && c.members.length > 0 && (
          <button
            className={'choose ' + (selected ? 'selecting' : '')}
            aria-label={
              i.medium
                ? 'Sélectionner ' + title(i)
                : 'Sélectionner les dessins du groupe ' + title(i)
            }
            aria-pressed={c.members.every((m) => selected?.includes(m.id))}
            onClick={(e) =>
              i.medium ? toggle(i.id, e.shiftKey) : include(c.members.map((m) => m.id))
            }
          >
            {c.members.every((m) => selected?.includes(m.id)) ? (
              '✓'
            ) : i.medium ? (
              '□'
            ) : (
              <ListChecks />
            )}
          </button>
        )}
        {owner && !trash && !selected && (
          <button
            className="heart"
            aria-label={i.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
            onClick={() =>
              act(i.medium ? 'edit' : 'group', { id: i.id, ids: [i.id], favorite: !i.favorite })
            }
          >
            <Heart
              className={i.favorite ? 'pf-favorite' : ''}
              size={20}
              fill={i.favorite ? 'currentColor' : 'none'}
            />
          </button>
        )}
      </article>
    )
  }
  const slideIndex = Math.min(slide, Math.max(0, cards.length - 1))
  const currentGroup = lib.groups.find((g) => g.id === current?.group_id)
  const nav = [
    ['', 'Dessins', LayoutGrid],
    ['groups', 'Groupes', Folder],
    ['favorites', 'Favoris', Heart],
    ['tags', 'Tags', Tags],
    ['trash', 'Corbeille', Trash2],
    ['settings', 'Réglages', SlidersVertical],
  ] as const
  const danger = (ids: string[], permanent = false) => {
    if (
      ids.length &&
      confirm(
        (permanent ? 'Supprimer définitivement ' : 'Mettre à la corbeille ') +
          ids.length +
          ' dessin(s) ?'
      )
    )
      void act(permanent ? 'purge' : 'trash', { ids, confirmed: true })
  }
  const layout = options.layout
  const galleryClass = 'works ' + layout + ' ' + options.size
  return (
    <div
      className={'yoru shell ' + (owner ? 'private ' : '') + (collapsed ? 'compact' : '')}
      onDragOver={(e) => {
        if (owner) e.preventDefault()
      }}
      onDrop={(e) => {
        if (owner) {
          e.preventDefault()
          if (e.dataTransfer.files.length) add([...e.dataTransfer.files])
        }
      }}
    >
      {owner && preview && (
        <div className="row selection theme-preview">
          Aperçu privé · {lib.themes.find((t) => t.id === theme)?.name}
          <button
            onClick={() => {
              setPreview('')
              open('settings')
            }}
          >
            Annuler
          </button>
          <button className="primary" onClick={() => act('settings', { theme: preview })}>
            Appliquer
          </button>
        </div>
      )}
      {owner && (
        <aside>
          <button
            title="Replier le menu"
            aria-label="Replier le menu"
            onClick={() => {
              localStorage.setItem('rail', JSON.stringify(!collapsed))
              fold(!collapsed)
            }}
          >
            <MoonStar className="moon" />
            <i className="pf-mark" aria-hidden="true" />
          </button>
          {nav.map(([id, label, Icon]) => (
            <button
              key={id}
              title={label}
              aria-label={label}
              className={
                (id === '' && !scope && !trash && !filters.favorites && !filters.kind) ||
                (id === 'trash' && trash) ||
                (id === 'groups' && (scope || filters.kind === 'groups')) ||
                (id === 'favorites' && filters.favorites)
                  ? 'active'
                  : ''
              }
              onClick={() => (['tags', 'settings'].includes(id) ? open(id) : home(id))}
            >
              <Icon />
              <span>{label}</span>
            </button>
          ))}
          <a href="/" title="Vue publique" aria-label="Vue publique">
            <Eye />
            <span>Vue publique</span>
          </a>
          <button className="mobileMenu" aria-label="Menu" onClick={() => open('menu')}>
            <Menu />
          </button>
          <form action="/logout" method="post">
            <input type="hidden" name="_csrf" value={logoutToken} />
            <button title="Déconnexion" aria-label="Déconnexion">
              <LogOut />
              <span>Déconnexion</span>
            </button>
          </form>
        </aside>
      )}
      <main>
        <header>
          <button className="brand pf-wordmark" onClick={() => home()}>
            <i className="pf-mark" aria-hidden="true" />
            portfolio
          </button>
          <label className="search">
            <Search />
            <input
              placeholder="Rechercher"
              list="tag-list"
              value={filters.q}
              onChange={(e) => {
                filter({ ...filters, q: e.target.value })
                show(0)
              }}
            />
          </label>
          <datalist id="tag-list">
            {names.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </datalist>
          <button title="Filtres" aria-label="Filtres" onClick={() => open('filters')}>
            <SlidersHorizontal />
            <span>Filtres</span>
          </button>
          <button
            title="Regrouper"
            aria-label="Regrouper"
            className={options.grouped ? 'active' : ''}
            onClick={() => {
              filter({ ...filters, kind: '' })
              prefs({ ...options, grouped: !options.grouped })
            }}
          >
            <Layers />
          </button>
          <button title="Affichage" aria-label="Affichage" onClick={() => open('display')}>
            <Settings2 />
          </button>
          {owner ? (
            <>
              <button
                className="selectAction"
                aria-label={selected ? 'Annuler' : 'Sélectionner'}
                aria-pressed={!!selected}
                onClick={() => {
                  select(selected ? null : [])
                }}
              >
                <ListChecks />
                <span>{selected ? 'Annuler' : 'Sélectionner'}</span>
              </button>
              <button className="primary pf-add" onClick={() => add()}>
                <Plus />
                Ajouter
              </button>
            </>
          ) : (
            <a href="/login" title="Connexion" aria-label="Connexion">
              <LogIn />
            </a>
          )}
        </header>
        {error && (
          <button role="alert" onClick={() => warn('')}>
            {error} ×
          </button>
        )}
        {failed.length > 0 && (
          <button
            onClick={() => {
              fail([])
              void refresh()
            }}
          >
            Réessayer les aperçus indisponibles
          </button>
        )}
        {transfers.progress}
        {active && <small>Préparation des aperçus…</small>}
        {transfers.waiting.length > 0 && (
          <div className="strip">
            {transfers.waiting.map((e) => (
              <span key={e.key}>
                <img src={e.url} alt="Transfert en cours" />
                {e.state}
              </span>
            ))}
          </div>
        )}
        <div className="row heading">
          {group && (
            <button onClick={back} aria-label="Retour">
              <ArrowLeft />
            </button>
          )}
          <h1 className="pf-heading">
            {group?.title ||
              (trash
                ? 'Corbeille'
                : filters.favorites
                  ? 'Favoris'
                  : filters.kind === 'groups'
                    ? 'Groupes'
                    : owner
                      ? 'Mes dessins'
                      : 'Galerie')}
          </h1>
          <small>{cards.length}</small>
          {owner && !scope && !trash && (
            <button onClick={() => open('new')}>
              <Folder size={17} />
              Nouveau groupe
            </button>
          )}
          <Sort options={options} set={prefs} />
          <i className="pf-ornament" aria-hidden="true" />
          <div className="row layouts">
            {[LayoutGrid, Columns3, GalleryHorizontal, CalendarDays].map((Icon, i) => {
              const name = ['grid', 'mosaic', 'carousel', 'timeline'][i]
              const label = ['Grille', 'Mosaïque', 'Carrousel', 'Chronologie'][i]
              return (
                <button
                  key={name}
                  title={label}
                  aria-label={label}
                  className={layout === name ? 'active' : ''}
                  onClick={() => prefs({ ...options, layout: name })}
                >
                  <Icon />
                </button>
              )
            })}
          </div>
        </div>
        {group && (
          <section className="stack">
            <p>{group.description}</p>
            <small>
              {[...new Set(ordered.map((d) => d.drawn_on).sort())]
                .filter((_, i, a) => i === 0 || i === a.length - 1)
                .map(date)
                .join(' – ')}
            </small>
            <small>{group.tags.join(' · ')}</small>
            <div className="row">
              {filterOn && <button onClick={() => filter(empty)}>Tout voir</button>}
              {owner && (
                <>
                  <button onClick={() => open('group')}>Modifier le groupe</button>
                  <button onClick={() => arrange(!reorder)}>
                    {reorder ? 'Terminer' : 'Réorganiser'}
                  </button>
                  <button
                    disabled={ordered.some((d) => d.replacing)}
                    onClick={() => {
                      if (
                        confirm(
                          'Supprimer définitivement ce groupe et mettre ' +
                            ordered.length +
                            ' dessin(s) séparément à la corbeille ?'
                        )
                      )
                        void act('deleteGroup', {
                          id: scope,
                          ids: lib.drawings
                            .filter((d) => d.group_id === scope && !d.deleted_at)
                            .map((d) => d.id),
                        })
                    }}
                  >
                    Supprimer le groupe
                  </button>
                </>
              )}
            </div>
          </section>
        )}
        {owner &&
          reorder &&
          scope &&
          ordered.map((d, i) => (
            <div key={d.id} data-position={i} className="row">
              <button
                aria-label="Déplacer"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerUp={(e) => {
                  const target = document
                    .elementFromPoint(e.clientX, e.clientY)
                    ?.closest<HTMLElement>('[data-position]')
                  if (target) reposition(i, Number(target.dataset.position))
                }}
              >
                <GripVertical />
              </button>
              {i + 1}. {title(d)}
              <button disabled={!i} onClick={() => reposition(i, i - 1)}>
                ↑
              </button>
              <button disabled={i === ordered.length - 1} onClick={() => reposition(i, i + 1)}>
                ↓
              </button>
            </div>
          ))}
        {filterOn && (
          <div className="row chips">
            {Object.entries(filters)
              .filter(([k, v]) => k !== 'any' && (Array.isArray(v) ? v.length : v))
              .map(([k, v]) => (
                <button
                  key={k}
                  className="chip"
                  onClick={() => filter({ ...filters, [k]: empty[k as keyof typeof empty] })}
                >
                  {filterLabel(v)} ×
                </button>
              ))}
            <button onClick={() => filter(empty)}>Réinitialiser</button>
          </div>
        )}
        {owner && trash && (
          <button
            disabled={!lib.drawings.some((d) => d.deleted_at)}
            onClick={() =>
              danger(
                lib.drawings.filter((d) => d.deleted_at).map((d) => d.id),
                true
              )
            }
          >
            Vider la corbeille
          </button>
        )}
        {selected && !preview && (
          <div className="row selection">
            <strong>
              {selected.length} sélectionné{selected.length > 1 ? 's' : ''}
            </strong>
            {!!hidden && (
              <span>
                dont {hidden} masqué{hidden > 1 ? 's' : ''} par les filtres
              </span>
            )}
            {!review && <button onClick={() => include(available)}>Tout sélectionner</button>}
            <button
              disabled={!selected.length && !review}
              onClick={() => {
                setReview(!review)
                show(0)
              }}
            >
              {review ? 'Retour aux résultats' : 'Voir la sélection'}
            </button>
            {trash ? (
              <>
                <button
                  disabled={!selected.length}
                  onClick={() => act('restore', { ids: selected })}
                >
                  Restaurer
                </button>
                <button onClick={() => danger(selected, true)}>Supprimer définitivement</button>
              </>
            ) : (
              <>
                <button
                  className="primary"
                  disabled={!selected.length}
                  onClick={() => open('bulk')}
                >
                  Modifier la sélection
                </button>
                {blocked && (
                  <small>
                    Corbeille indisponible pendant le remplacement de {title(blocked)} (n°
                    {blocked.id}).
                  </small>
                )}
                <button disabled={!selected.length || !!blocked} onClick={() => danger(selected)}>
                  Corbeille
                </button>
              </>
            )}
            <button onClick={() => select(null)}>Quitter la sélection</button>
          </div>
        )}
        {!cards.length ? (
          <div className="nothing">
            {filterOn
              ? 'Aucun résultat'
              : trash
                ? 'La corbeille est vide'
                : 'Aucun dessin pour le moment'}
          </div>
        ) : layout === 'carousel' ? (
          <section className="carousel">
            <div className="row">
              <button
                aria-label="Précédent"
                disabled={!slideIndex}
                onClick={() => show(slideIndex - 1)}
              >
                <ChevronLeft />
              </button>
              {cards.slice(Math.max(0, slideIndex - 1), slideIndex + 2).map((c) => (
                <div key={key(c.item)} className={cards[slideIndex] === c ? 'center' : 'neighbor'}>
                  {card(c)}
                </div>
              ))}
              <button
                aria-label="Suivant"
                disabled={slideIndex + 1 === cards.length}
                onClick={() => show(slideIndex + 1)}
              >
                <ChevronRight />
              </button>
            </div>
            <div className="strip">
              {shown.map((c, i) => (
                <button
                  key={key(c.item)}
                  className={i === slideIndex ? 'active' : ''}
                  onClick={() => show(i)}
                >
                  {c.photo?.preview_key ? (
                    <img alt={title(c.item)} src={image(c.photo, 200, owner)} />
                  ) : (
                    title(c.item)
                  )}
                </button>
              ))}
            </div>
          </section>
        ) : layout === 'timeline' ? (
          Object.entries(Object.groupBy(shown, (c) => c.day.slice(0, 7) || 'Sans date')).map(
            ([month, items]) => (
              <section key={month}>
                <h2>
                  {month === 'Sans date'
                    ? month
                    : new Date(month + '-01T12:00').toLocaleDateString('fr', {
                        month: 'long',
                        year: 'numeric',
                      })}
                </h2>
                <div className={galleryClass}>{items?.map(card)}</div>
              </section>
            )
          )
        ) : (
          <div className={galleryClass}>{shown.map(card)}</div>
        )}
        <div ref={sentinel} />
        {cards.length > 30 && (
          <button onClick={() => window.scrollTo(0, 0)}>
            <ArrowUp />
            Haut de page
          </button>
        )}
      </main>
      {(panel || current) && (
        <Dialog close={close} wide={!panel}>
          {panel === 'filters' ? (
            <>
              <FilterForm
                lib={lib}
                owner={owner}
                filters={filters}
                set={(f) => {
                  filter(f)
                  show(0)
                }}
              />
              <button className="primary mt-4" onClick={close}>
                Voir les résultats · {cards.length}
              </button>
            </>
          ) : panel === 'display' ? (
            <>
              <h2>Affichage</h2>
              <Display options={options} set={prefs} />
            </>
          ) : owner && panel === 'menu' ? (
            <div className="stack">
              <h2>Menu</h2>
              {nav.map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => (['tags', 'settings'].includes(id) ? open(id) : home(id))}
                >
                  {label}
                </button>
              ))}
              <a href="/">Vue publique</a>
              <form action="/logout" method="post">
                <input type="hidden" name="_csrf" value={logoutToken} />
                <button>Déconnexion</button>
              </form>
            </div>
          ) : owner && panel === 'settings' ? (
            <SettingsPanel
              preview={(id) => {
                open('')
                setPreview(id)
              }}
              lib={lib}
              act={act}
              options={options}
              open={(name) => (name === 'trash' ? home('trash') : open(name))}
            />
          ) : owner && panel === 'tags' ? (
            <TagAdmin lib={lib} act={act} />
          ) : owner && panel === 'bulk' ? (
            <Bulk lib={lib} act={act} ids={selected || []} />
          ) : owner && panel === 'add' ? (
            <ImportForm
              lib={lib}
              groupId={scope}
              files={files}
              submit={(b) => {
                open('')
                if (trash) home()
                void transfers.start(b)
              }}
            />
          ) : owner && ['edit', 'group', 'new'].includes(panel) ? (
            <Edit
              lib={lib}
              item={panel === 'new' ? null : panel === 'group' ? group! : current!}
              act={act}
            />
          ) : (
            current && (
              <div className="detail">
                <button
                  className="picture"
                  disabled={!current.preview_key}
                  onClick={() => expand(true)}
                >
                  {current.preview_key ? (
                    <img src={image(current, 1920, owner)} alt={title(current)} />
                  ) : (
                    statusLabel(current)
                  )}
                </button>
                <div className="stack">
                  <div className="row">
                    <button aria-label="Précédent" disabled={index <= 0} onClick={() => go(-1)}>
                      <ChevronLeft />
                    </button>
                    {index + 1} / {neighbors.length}
                    <button
                      aria-label="Suivant"
                      disabled={index >= neighbors.length - 1}
                      onClick={() => go(1)}
                    >
                      <ChevronRight />
                    </button>
                  </div>
                  <h2>{title(current)}</h2>
                  <p>
                    {date(current.drawn_on)} · {current.medium === 'paper' ? 'Papier' : 'Numérique'}
                  </p>
                  <p className="whitespace-pre-wrap">{current.description}</p>
                  {currentGroup && (
                    <button onClick={() => visit(currentGroup)}>
                      <Folder />
                      {currentGroup.title}
                    </button>
                  )}
                  <div className="chips">
                    {current.tags.map((t) => (
                      <span className="chip" key={t}>
                        {t}
                      </span>
                    ))}
                    {currentGroup?.tags.map((t) => (
                      <small key={t}>↳ {t}</small>
                    ))}
                  </div>
                  {owner && (
                    <>
                      <small>
                        {current.is_public ? 'Public' : 'Privé'} · {statusLabel(current)}
                      </small>
                      {current.created_at && (
                        <small>
                          Ajout · {new Date(current.created_at).toLocaleString('fr')}
                          <br />
                          Modification · {new Date(current.updated_at!).toLocaleString('fr')}
                        </small>
                      )}
                      <a download href={'/gestion/images/' + current.id + '/original'}>
                        Télécharger l’original
                      </a>
                      {current.deleted_at ? (
                        <>
                          <p>
                            Expiration ·{' '}
                            {new Date(
                              Date.parse(current.deleted_at) + 720 * 3600000
                            ).toLocaleString('fr')}
                          </p>
                          <button onClick={() => act('restore', { ids: [current.id] })}>
                            Restaurer en privé
                          </button>
                          <button onClick={() => danger([current.id], true)}>
                            Supprimer définitivement
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="primary" onClick={() => open('edit')}>
                            Modifier
                          </button>
                          {currentGroup && currentGroup.cover !== current.id && (
                            <button
                              onClick={() =>
                                act('group', { id: currentGroup.id, cover: current.id })
                              }
                            >
                              Définir comme couverture
                            </button>
                          )}
                          {current.state === 'failed' && (
                            <button onClick={() => act('retry', { ids: [current.id] })}>
                              Relancer
                            </button>
                          )}
                          {current.preview_key && (
                            <label className="pick">
                              {current.replacing ? 'Remplacement en cours…' : 'Remplacer'}
                              <input
                                type="file"
                                className="sr-only"
                                disabled={current.replacing}
                                accept="image/*,.heic,.heif,.tiff"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0]
                                  e.target.value = ''
                                  if (
                                    !file ||
                                    !confirm(
                                      'Remplacer « ' +
                                        title(current) +
                                        ' » sans historique ?' +
                                        (current.is_public
                                          ? ' La nouvelle image pourra être publique.'
                                          : '')
                                    )
                                  )
                                    return
                                  try {
                                    const result = await api(
                                      '/gestion/dessins',
                                      { replace: current.id, confirmed: true },
                                      file
                                    )
                                    if (result.status === 'duplicate') {
                                      if (result.id === current.id)
                                        alert('Cette image est déjà utilisée pour ce dessin.')
                                      else if (
                                        confirm(
                                          result.trashed
                                            ? 'Doublon. Voir dans la corbeille ?'
                                            : 'Doublon. Voir le dessin ?'
                                        )
                                      ) {
                                        if (result.trashed) home('trash')
                                        else visit(lib.drawings.find((d) => d.id === result.id))
                                      }
                                    }
                                    await refresh()
                                  } catch (err) {
                                    alert(String(err))
                                  }
                                }}
                              />
                            </label>
                          )}
                          <button disabled={current.replacing} onClick={() => danger([current.id])}>
                            Mettre à la corbeille
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
                {fullscreen && (
                  <Viewer
                    key={current.id}
                    item={current}
                    owner={owner}
                    close={() => expand(false)}
                    go={go}
                    index={index}
                    total={neighbors.length}
                  />
                )}
              </div>
            )
          )}
        </Dialog>
      )}
    </div>
  )
}
