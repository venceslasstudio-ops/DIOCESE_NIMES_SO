'use client'

import { useActionState } from 'react'
import { useFormStatus } from 'react-dom'
import { ArrowRight, Check, Loader2 } from 'lucide-react'
import { Field } from '@/components/ui/field'
import { requestMagicLink } from './actions'
import { initialLoginState, type LoginState } from './state'

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn btn-primary btn-block"
      style={{ marginTop: 8, opacity: pending ? 0.7 : 1 }}
    >
      {pending ? (
        <>
          <Loader2 size={14} className="animate-spin" /> Envoi en cours…
        </>
      ) : (
        <>
          Recevoir un lien magique <ArrowRight size={14} />
        </>
      )}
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
        className="surface-sage"
        style={{
          padding: 16,
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
          borderLeft: '3px solid var(--c-primary)',
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            background: 'var(--c-primary)',
            color: '#F4EFE7',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0,
          }}
        >
          <Check size={14} />
        </div>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
            Lien envoyé. Vérifiez votre boîte mail.
          </div>
          <div style={{ fontSize: 11, color: 'var(--c-secondary)', lineHeight: 1.45 }}>
            Un e-mail a été envoyé à <strong>{state.email}</strong>. Cliquez sur le lien (valable 15
            min) pour vous connecter. Pensez à regarder vos spams si rien n&apos;arrive sous 2 min.
          </div>
        </div>
      </div>
    )
  }

  return (
    <form action={formAction} noValidate>
      <Field label="Adresse e-mail" hint="Celle de votre paroisse" error={state.error ?? undefined}>
        <input
          name="email"
          className="input"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email ?? ''}
          placeholder="prenom.nom@nimes-sud.catholique.fr"
        />
      </Field>
      <SubmitButton />
    </form>
  )
}
