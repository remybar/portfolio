import { useState } from 'react'
import { api } from '~/lib/api'
export default function Account({ kind }: { kind: string }) {
  const [message, set] = useState('')
  const forgot = kind === 'oubli'
  return (
    <main className="yoru mx-auto max-w-md p-6">
      <h1>portfolio</h1>
      <form
        className="stack"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            const response = await api('/compte/' + kind, {
              ...Object.fromEntries(new FormData(e.currentTarget)),
              token: location.hash.slice(1),
            })
            set(response.message)
          } catch (error) {
            set(String(error))
          }
        }}
      >
        {forgot ? (
          <label>
            Adresse e-mail
            <input name="email" type="email" required />
          </label>
        ) : kind === 'reset' ? (
          <label>
            Nouveau mot de passe
            <input name="password" type="password" minLength={15} required />
          </label>
        ) : null}
        <button className="primary">
          {forgot
            ? 'Recevoir un lien'
            : kind === 'reset'
              ? 'Modifier le mot de passe'
              : 'Confirmer mon adresse'}
        </button>
        <p role="status">{message}</p>
        <a href="/login">Retour à la connexion</a>
      </form>
    </main>
  )
}
