'use client'

import { useActionState, useState } from 'react'
import { useFormStatus } from 'react-dom'

import { submitContact } from './actions'
import { initialContactState, type ContactState } from './state'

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
      {pending ? 'Envoi en cours…' : 'Envoyer mon message'}
    </button>
  )
}

const inputBase: React.CSSProperties = {
  width: '100%',
  padding: '12px 14px',
  borderRadius: 'var(--r-3)',
  border: '1px solid var(--c-border-strong)',
  fontSize: 14,
  fontFamily: 'inherit',
  background: 'var(--c-surface)',
  color: 'var(--c-text)',
}

const labelBase: React.CSSProperties = {
  display: 'block',
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--c-text-secondary)',
  marginBottom: 6,
}

export function ContactForm({
  paroisses,
  defaultParoisseSlug,
  userEmail,
}: {
  paroisses: ParoisseOption[]
  defaultParoisseSlug?: string | null
  userEmail: string | null
}) {
  const [state, formAction] = useActionState<ContactState, FormData>(
    submitContact,
    initialContactState,
  )
  const [msgCount, setMsgCount] = useState(0)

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
          Votre message a été envoyé à l&apos;équipe paroissiale.
        </div>
        <p style={{ fontSize: 14, color: 'var(--c-text-muted)', lineHeight: 1.55 }}>
          {state.emailSent
            ? 'Vous recevrez une réponse sous 48 h ouvrées. Merci de votre confiance.'
            : "Votre demande a été enregistrée. L'équipe paroissiale vous recontactera sous 48 h ouvrées."}
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} noValidate>
      <label htmlFor="contact-paroisse" style={labelBase}>
        Paroisse destinataire
      </label>
      <select
        id="contact-paroisse"
        name="paroisseSlug"
        required
        defaultValue={state.values?.paroisseSlug ?? defaultParoisseSlug ?? ''}
        style={{ ...inputBase, appearance: 'none' }}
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

      <label htmlFor="contact-sujet" style={{ ...labelBase, marginTop: 14 }}>
        Sujet
      </label>
      <input
        id="contact-sujet"
        name="sujet"
        type="text"
        required
        minLength={3}
        maxLength={100}
        defaultValue={state.values?.sujet ?? ''}
        placeholder="Préparation au baptême, demande d&rsquo;information…"
        style={inputBase}
      />

      <label htmlFor="contact-message" style={{ ...labelBase, marginTop: 14 }}>
        Votre message
      </label>
      <textarea
        id="contact-message"
        name="message"
        rows={6}
        required
        minLength={20}
        maxLength={1500}
        defaultValue={state.values?.message ?? ''}
        onChange={(e) => setMsgCount(e.target.value.length)}
        placeholder="Décrivez votre demande en quelques lignes…"
        style={{ ...inputBase, resize: 'vertical', minHeight: 140 }}
      />
      <div
        style={{
          fontSize: 11,
          color: 'var(--c-text-faint)',
          marginTop: 4,
          textAlign: 'right',
        }}
      >
        {msgCount || (state.values?.message?.length ?? 0)}/1500
      </div>

      <label htmlFor="contact-email" style={{ ...labelBase, marginTop: 14 }}>
        Votre e-mail
      </label>
      <input
        id="contact-email"
        name="emailContact"
        type="email"
        required
        autoComplete="email"
        defaultValue={state.values?.emailContact ?? userEmail ?? ''}
        placeholder="prenom.nom@exemple.fr"
        style={inputBase}
      />

      <label htmlFor="contact-tel" style={{ ...labelBase, marginTop: 14 }}>
        Téléphone{' '}
        <span style={{ fontWeight: 400, color: 'var(--c-text-faint)' }}>(facultatif)</span>
      </label>
      <input
        id="contact-tel"
        name="telephone"
        type="tel"
        autoComplete="tel"
        defaultValue={state.values?.telephone ?? ''}
        placeholder="06 12 34 56 78"
        style={inputBase}
      />

      <label
        htmlFor="contact-consent"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          marginTop: 16,
          padding: 12,
          background: 'var(--c-neutral-50)',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border)',
          cursor: 'pointer',
          fontSize: 12,
          color: 'var(--c-text-secondary)',
          lineHeight: 1.5,
        }}
      >
        <input
          id="contact-consent"
          name="consentement"
          type="checkbox"
          required
          defaultChecked={state.values?.consentement ?? false}
          style={{ marginTop: 3, accentColor: 'var(--c-primary)' }}
        />
        <span>
          J&apos;accepte que mes coordonnées soient transmises à l&apos;équipe paroissiale pour
          répondre à ma demande. Elles ne seront pas utilisées à d&apos;autres fins, conformément au
          RGPD.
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
        Réponse sous 48 h ouvrées. Pour une urgence (obsèques), composez le numéro de garde affiché
        en bas de la page d&apos;accueil.
      </p>
    </form>
  )
}
