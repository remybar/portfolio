import { MoonStar, Server, Cpu, RefreshCw, LogIn, LogOut } from 'lucide-react'
import { Card } from '~/components/ui/card'

export default function Status({
  web,
  worker,
  logoutToken,
}: {
  web: boolean
  worker: boolean
  logoutToken?: string
}) {
  return (
    <main className="mx-auto max-w-xl px-5 py-12 sm:py-24">
      <header className="flex items-center gap-3 text-xl font-bold">
        <MoonStar className="text-primary" /> portfolio
        {logoutToken ? (
          <form method="post" action="/logout" className="ml-auto">
            <input type="hidden" name="_csrf" value={logoutToken} />
            <button
              type="submit"
              className="flex min-h-11 items-center gap-2 text-base font-medium hover:text-primary"
            >
              <LogOut size={20} /> Se déconnecter
            </button>
          </form>
        ) : (
          <a
            href="/login"
            aria-label="Connexion"
            className="ml-auto grid size-11 place-items-center rounded-lg hover:bg-card hover:text-primary"
          >
            <LogIn size={20} />
          </a>
        )}
      </header>
      <h1 className="mb-6 mt-12 text-3xl font-semibold">
        {logoutToken ? 'Gestion' : 'État des services'}
      </h1>
      <Card className="gap-0 divide-y divide-border border-border px-5 py-1" aria-live="polite">
        {[
          { label: 'Serveur web', icon: Server, ready: web },
          { label: 'Worker', icon: Cpu, ready: worker },
        ].map(({ label, icon: Icon, ready }) => (
          <div key={label} className="flex items-center gap-3 py-5">
            <Icon className="text-primary" />
            <span className="font-medium">{label}</span>
            <span className={ready ? 'ml-auto text-emerald-300' : 'ml-auto text-amber-300'}>
              {ready ? 'Prêt' : 'Indisponible'}
            </span>
          </div>
        ))}
      </Card>
      <a
        href={logoutToken ? '/gestion' : '/'}
        className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-background"
      >
        <RefreshCw size={18} /> Actualiser
      </a>
    </main>
  )
}
