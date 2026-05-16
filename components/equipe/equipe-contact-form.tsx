'use client'

import { useRef, useState, useTransition } from 'react'
import { sendContactEquipe } from '@/app/(frontend)/equipe/actions'
import { IconCheck, IconMail } from '@/components/design-system/primitives'

interface EquipeContactFormProps {
  destinataireNom: string
  destinataireSlug: string
}

export function EquipeContactForm({ destinataireNom, destinataireSlug }: EquipeContactFormProps) {
  const [pending, startTransition] = useTransition()
  const [state, setState] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMsg, setErrorMsg] = useState<string>('')
  const formRef = useRef<HTMLFormElement>(null)

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await sendContactEquipe(fd)
      if (result.ok) {
        setState('success')
        formRef.current?.reset()
      } else {
        setState('error')
        setErrorMsg(result.error ?? 'Erreur inconnue.')
      }
    })
  }

  if (state === 'success') {
    return (
      <div
        style={{
          padding: '14px 16px',
          background: 'color-mix(in srgb, var(--c-secondary) 12%, transparent)',
          borderRadius: 'var(--r-3)',
          border: '1px solid var(--c-border)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 13.5,
          color: 'var(--c-secondary)',
        }}
        role="status"
        aria-live="polite"
      >
        <IconCheck size={18} color="var(--c-secondary)" />
        Message transmis à la paroisse.
      </div>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="destinataireNom" value={destinataireNom} />
      <input type="hidden" name="destinataireSlug" value={destinataireSlug} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <label
            htmlFor="sujet-contact"
            className="micro"
            style={{ marginBottom: 6, display: 'block' }}
          >
            Sujet (optionnel)
          </label>
          <input
            id="sujet-contact"
            name="sujet"
            type="text"
            maxLength={120}
            placeholder="Votre sujet…"
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 'var(--r-2)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              fontSize: 13.5,
              color: 'var(--c-text)',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div>
          <label
            htmlFor="message-contact"
            className="micro"
            style={{ marginBottom: 6, display: 'block' }}
          >
            Message
          </label>
          <textarea
            id="message-contact"
            name="message"
            required
            minLength={5}
            maxLength={2000}
            rows={4}
            placeholder="Votre message…"
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: 'var(--r-2)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-surface)',
              fontSize: 13.5,
              color: 'var(--c-text)',
              fontFamily: 'inherit',
              resize: 'vertical',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {state === 'error' && errorMsg ? (
          <p style={{ fontSize: 12, color: 'var(--c-urgent)', margin: 0 }} role="alert">
            {errorMsg}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary btn-block"
          aria-busy={pending}
        >
          <IconMail size={16} />
          {pending ? 'Envoi…' : 'Écrire via la paroisse'}
        </button>
      </div>

      <p
        style={{
          fontSize: 11,
          color: 'var(--c-text-faint)',
          marginTop: 8,
          textAlign: 'center',
          margin: '8px 0 0',
        }}
      >
        Email générique — pas de coordonnées personnelles.
      </p>
    </form>
  )
}
