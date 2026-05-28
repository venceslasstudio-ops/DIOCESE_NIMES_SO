'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'

import { submitIntention } from './actions'
import { initialIntentionState, type IntentionState } from './state'

type ParoisseOption = { slug: string; nom: string }

function SubmitButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn btn-primary btn-block"
      style={{ marginTop: 14, opacity: pending ? 0.7 : 1 }}
    >
      {pending ? 'Envoi en cours…' : 'Confier mon intention'}
    </button>
  )
}

export function IntentionForm({
  paroisses,
  defaultParoisseSlug,
  userLoggedIn,
  userName,
}: {
  paroisses: ParoisseOption[]
  defaultParoisseSlug?: string | null
  userLoggedIn: boolean
  userName: string | null
}) {
  const [state, formAction] = useActionState<IntentionState, FormData>(
    submitIntention,
    initialIntentionState,
  )
  const [count, setCount] = useState(0)

  if (state.ok) {
    return (
      <div
        style={{
          padding: 18,
          borderRadius: 'var(--r-4)',
          background: 'var(--c-neutral-50)',
          border: '1px solid var(--c-border-strong)',
          borderLeft: '3px solid var(--c-primary)',
        }}
      >
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 17,
            fontWeight: 600,
            color: 'var(--c-text)',
            marginBottom: 6,
          }}
        >
          Votre intention a été enregistrée.
        </div>
        <p
          style={{
            fontSize: 14,
            color: 'var(--c-text-muted)',
            lineHeight: 1.55,
          }}
        >
          Elle sera priée à la prochaine messe et confiée à l&apos;équipe paroissiale pour
          validation. Merci de la confiance que vous accordez à votre communauté.
        </p>
      </div>
    )
  }

  const initialContenu = state.values?.contenu ?? ''

  return (
    <form action={formAction} noValidate>
      <label
        htmlFor="intention-contenu"
        style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--c-text-secondary)',
          marginBottom: 6,
        }}
      >
        Votre intention
      </label>
      <textarea
        id="intention-contenu"
        name="contenu"
        rows={5}
        required
        minLength={10}
        maxLength={500}
        defaultValue={initialContenu}
        onChange={(e) => setCount(e.target.value.length)}
        placeholder="Pour la guérison de…, pour la famille X, en action de grâce…"
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border-strong)',
          fontSize: 14,
          fontFamily: 'inherit',
          background: 'var(--c-surface)',
          color: 'var(--c-text)',
          resize: 'vertical',
          minHeight: 110,
        }}
      />
      <div
        style={{
          fontSize: 11,
          color: 'var(--c-text-faint)',
          marginTop: 4,
          textAlign: 'right',
        }}
      >
        {count || initialContenu.length}/500
      </div>

      <label
        htmlFor="intention-paroisse"
        style={{
          display: 'block',
          fontSize: 12,
          fontWeight: 600,
          color: 'var(--c-text-secondary)',
          marginTop: 14,
          marginBottom: 6,
        }}
      >
        Paroisse destinataire
      </label>
      <select
        id="intention-paroisse"
        name="paroisseSlug"
        required
        defaultValue={state.values?.paroisseSlug ?? defaultParoisseSlug ?? ''}
        style={{
          width: '100%',
          padding: '12px 14px',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border-strong)',
          fontSize: 14,
          fontFamily: 'inherit',
          background: 'var(--c-surface)',
          color: 'var(--c-text)',
          appearance: 'none',
        }}
      >
        <option value="" disabled>
          Choisir une paroisse…
        </option>
        {paroisses.map((p) => (
          <option key={p.slug} value={p.slug}>
            {p.nom}
          </option>
        ))}
      </select>

      <label
        htmlFor="intention-anonyme"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          marginTop: 14,
          padding: 10,
          background: 'var(--c-neutral-50)',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border)',
          cursor: 'pointer',
          fontSize: 13,
          color: 'var(--c-text-secondary)',
        }}
      >
        <input
          id="intention-anonyme"
          name="anonyme"
          type="checkbox"
          defaultChecked={state.values?.anonyme ?? !userLoggedIn}
          style={{ marginTop: 3, accentColor: 'var(--c-primary)' }}
        />
        <span>
          Rester anonyme.{' '}
          {userLoggedIn && userName ? (
            <em style={{ color: 'var(--c-text-muted)' }}>
              Sinon votre prénom ({userName}) sera transmis à l&apos;équipe paroissiale.
            </em>
          ) : (
            <em style={{ color: 'var(--c-text-muted)' }}>
              Sans connexion, votre intention sera anonyme par défaut.
            </em>
          )}
        </span>
      </label>

      {state.error ? (
        <div
          role="alert"
          style={{
            marginTop: 10,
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

      <p
        style={{
          marginTop: 10,
          fontSize: 11,
          color: 'var(--c-text-faint)',
          lineHeight: 1.5,
        }}
      >
        Vos intentions sont relues par un modérateur avant publication. Conformément au RGPD, en
        cliquant sur « Confier » vous acceptez que votre intention soit transmise à l&apos;équipe
        paroissiale.
      </p>
    </form>
  )
}
