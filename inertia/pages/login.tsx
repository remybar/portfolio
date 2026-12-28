import { Password } from '~/components/password'
import { ArrowRight, MoonStar } from 'lucide-react'
import { Card } from '~/components/ui/card'

export default function Login({ csrfToken, error }: { csrfToken: string; error?: string }) {
  return (
    <main className="mx-auto max-w-md px-5 py-12 sm:py-24">
      <a href="/" className="inline-flex min-h-11 items-center gap-3 text-xl font-bold">
        <MoonStar className="moon text-primary" />
        <i className="pf-mark" aria-hidden="true" />
        <span className="pf-wordmark">portfolio</span>
      </a>
      <h1 className="mt-10 mb-6 text-3xl font-semibold">Connexion</h1>
      <Card className="border-border px-6">
        <form action="/login" method="post" className="flex flex-col gap-5">
          <input type="hidden" name="_csrf" value={csrfToken} />
          <label className="grid gap-2 font-medium">
            Adresse e-mail
            <input
              type="text"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              name="email"
              autoComplete="username"
              required
              maxLength={254}
              className="min-h-12 rounded-lg border border-border bg-background px-3 focus:outline-primary"
            />
          </label>
          <label className="grid gap-2 font-medium">
            Mot de passe
            <Password
              name="password"
              autoComplete="current-password"
              required
              maxLength={256}
              className="min-h-12 rounded-lg border border-border bg-background px-3 focus:outline-primary"
            />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" name="remember" value="1" className="size-5 accent-primary" />
            Se souvenir de moi pendant 30 jours
          </label>
          {error && (
            <p role="alert" className="text-rose-300">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary font-semibold text-background"
          >
            Se connecter <ArrowRight size={18} />
          </button>
        </form>
        <a className="text-primary" href="/compte/oubli">
          Mot de passe oublié ?
        </a>
      </Card>
    </main>
  )
}
