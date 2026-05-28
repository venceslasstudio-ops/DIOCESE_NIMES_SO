'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'

import { requestMagicLink } from './actions'
import { initialLoginState, type LoginState } from './state'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn btn-primary btn-block"
      style={{ marginTop: 12, opacity: pending ? 0.7 : 1 }}
    >
      {pending ? 'Envoi en cours…' : 'Recevoir mon lien de connexion'}
    </button>
  )
}

export function LoginForm() {
  const [state, formAction] = useActionState<LoginState, FormData>(
    requestMagicLink,
    initialLoginState,
  )

  if (state.ok) {
    return (
      <div
        style={{
          padding: 16,
          borderRadius: 'var(--r-4)',
          background: 'var(--c-neutral-50)',
          border: '1px solid var(--c-border-strong)',
          borderLeft: '3px solid var(--c-primary)',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 16,
            fontWeight: 600,
            color: 'var(--c-text)',
            marginBottom: 6,
          }}
        >
          Lien envoyé. Vérifiez votre boîte mail.
        </div>
        <div style={{ fontSize: 13, color: 'var(--c-text-muted)', lineHeight: 1.5 }}>
          Un e-mail vient d&apos;être envoyé à <strong>{state.email}</strong>. Cliquez sur le lien
          (valable 15&nbsp;min) pour vous connecter. Pensez à regarder vos spams si rien
          n&apos;arrive sous 2&nbsp;minutes.
        </div>
      </div>
    )
  }

  return (
    <form action={formAction} noValidate>
      <label
        htmlFor="login-email"
        style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--c-text-secondary)',
          marginBottom: 6,
        }}
      >
        Adresse e-mail
      </label>
      <input
        id="login-email"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={state.email ?? ''}
        placeholder="prenom.nom@exemple.fr"
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border-strong)',
          fontSize: 14,
          fontFamily: 'inherit',
          background: 'var(--c-surface)',
          color: 'var(--c-text)',
        }}
      />
      {state.error ? (
        <div
          role="alert"
          style={{
            marginTop: 8,
            fontSize: 12,
            color: 'var(--c-urgent)',
            background: 'rgba(184, 59, 59, 0.08)',
            padding: '8px 10px',
            borderRadius: 'var(--r-2)',
          }}
        >
          {state.error}
        </div>
      ) : null}
      <SubmitButton />
    </form>
  )
}
