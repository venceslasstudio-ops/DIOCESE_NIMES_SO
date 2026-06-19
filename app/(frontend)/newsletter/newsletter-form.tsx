'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const PAROISSES = [
  { slug: 'bethleem', nom: 'Bethléem', couleur: 'var(--p-bethleem)' },
  { slug: 'notre-dame-des-enfants', nom: 'Notre-Dame des Enfants', couleur: 'var(--p-nde)' },
  { slug: 'caissargues', nom: 'Caissargues', couleur: 'var(--p-caissargues)' },
  { slug: 'saint-pierre', nom: 'Saint-Pierre', couleur: 'var(--p-stpierre)' },
  { slug: 'saint-cesaire', nom: 'Saint-Césaire', couleur: 'var(--p-stcesaire)' },
] as const

const schema = z.object({
  email: z.email('Email invalide.'),
  prenom: z.string().max(60).optional(),
  paroisseSlug: z.string().optional(),
  consentChecked: z.literal(true, { message: 'Le consentement est obligatoire.' }),
  website_url: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

type SubmitResult = { ok: true; action: string } | { ok: false; error: string }

interface NewsletterFormProps {
  source?: 'page newsletter' | 'footer signup' | 'iOS install prompt'
}

const inputStyle: React.CSSProperties = {
  marginTop: 8,
  padding: '12px 14px',
  border: '1px solid var(--c-border)',
  borderRadius: 'var(--r-2)',
  background: 'var(--c-surface)',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
  color: 'var(--c-text)',
  fontFamily: 'inherit',
  outline: 'none',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 10.5,
  fontWeight: 600,
  letterSpacing: '0.12em',
  textTransform: 'uppercase',
  color: 'var(--c-text-muted)',
}

export function NewsletterForm({ source = 'page newsletter' }: NewsletterFormProps) {
  const [result, setResult] = useState<SubmitResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [selectedParoisse, setSelectedParoisse] = useState<string>('')
  const [selectOpen, setSelectOpen] = useState(false)
  // Mirror du state RHF pour rendre visuellement l'état coché — fix bug B2.
  const [consentChecked, setConsentChecked] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormValues) {
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, source }),
      })
      const json = (await res.json()) as { ok?: boolean; action?: string; error?: string }
      if (res.ok && json.ok) {
        setResult({ ok: true, action: json.action ?? 'created' })
      } else {
        setResult({ ok: false, error: json.error ?? 'Une erreur est survenue.' })
      }
    } catch {
      setResult({ ok: false, error: 'Impossible de contacter le serveur.' })
    } finally {
      setLoading(false)
    }
  }

  if (result?.ok) {
    if (result.action === 'already_subscribed') {
      return (
        <div
          role="status"
          aria-live="polite"
          style={{
            padding: '20px 16px',
            textAlign: 'center',
            borderRadius: 'var(--r-3)',
            border: '1px solid rgba(75,181,67,0.25)',
            background: '#edf7ec',
          }}
        >
          <p style={{ fontSize: 16, fontWeight: 600, color: '#2e6b2a' }}>
            Vous êtes déjà inscrit !
          </p>
          <p style={{ marginTop: 4, fontSize: 13, color: '#4a8a45' }}>
            Vous recevez déjà notre newsletter. Merci !
          </p>
        </div>
      )
    }

    return (
      <div
        role="status"
        aria-live="polite"
        style={{
          padding: '20px 16px',
          textAlign: 'center',
          borderRadius: 'var(--r-3)',
          border: '1px solid color-mix(in srgb, var(--c-primary) 18%, transparent)',
          background: 'var(--c-primary-soft)',
        }}
      >
        <div style={{ fontSize: 28, marginBottom: 8 }}>
          <svg
            width={28}
            height={28}
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--c-primary)"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{ display: 'inline-block' }}
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </svg>
        </div>
        <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--c-primary)' }}>
          Vérifiez votre boîte mail
        </p>
        <p style={{ marginTop: 4, fontSize: 13, color: 'var(--c-text-secondary)' }}>
          Un email de confirmation vient d&apos;être envoyé. Cliquez sur le lien pour finaliser
          votre inscription.
        </p>
        <button
          type="button"
          onClick={() => {
            setResult(null)
          }}
          style={{
            marginTop: 12,
            fontSize: 12,
            color: 'var(--c-violet)',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            textDecoration: 'underline',
          }}
        >
          Renvoyer un email
        </button>
      </div>
    )
  }

  const selectedParoisseData = PAROISSES.find((p) => p.slug === selectedParoisse)

  return (
    <form
      onSubmit={(e) => {
        void handleSubmit(onSubmit)(e)
      }}
      noValidate
      aria-label="Formulaire d'inscription newsletter"
      style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
    >
      {/* Honeypot */}
      <div aria-hidden="true" style={{ display: 'none' }}>
        <input type="text" tabIndex={-1} autoComplete="off" {...register('website_url')} />
      </div>

      {/* Email field */}
      <div>
        <label htmlFor="nl-email" style={labelStyle}>
          Adresse email{' '}
          <span aria-hidden="true" style={{ color: 'var(--c-urgent)', textTransform: 'none' }}>
            *
          </span>
        </label>
        <input
          id="nl-email"
          type="email"
          autoComplete="email"
          aria-required="true"
          aria-describedby={errors.email ? 'nl-email-error' : undefined}
          placeholder="vous@email.com"
          style={{
            ...inputStyle,
            borderColor: errors.email ? 'var(--c-urgent)' : 'var(--c-border)',
          }}
          {...register('email')}
        />
        {errors.email ? (
          <p
            id="nl-email-error"
            role="alert"
            style={{ marginTop: 4, fontSize: 12, color: 'var(--c-urgent)' }}
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      {/* Prénom field */}
      <div style={{ marginTop: 14 }}>
        <label htmlFor="nl-prenom" style={labelStyle}>
          Prénom{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)', fontWeight: 400 }}>
            (facultatif)
          </span>
        </label>
        <input
          id="nl-prenom"
          type="text"
          autoComplete="given-name"
          placeholder="Marie"
          style={inputStyle}
          {...register('prenom')}
        />
      </div>

      {/* Paroisse select */}
      <div style={{ marginTop: 14 }}>
        <label htmlFor="nl-paroisse" style={labelStyle}>
          Paroisse principale{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)', fontWeight: 400 }}>
            (facultatif)
          </span>
        </label>
        {/* Custom select — visual pill matching canvas */}
        <div style={{ position: 'relative' }}>
          <button
            id="nl-paroisse"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={selectOpen}
            onClick={() => {
              setSelectOpen((o) => !o)
            }}
            style={{
              ...inputStyle,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span
              className="dot"
              style={{
                background: selectedParoisseData
                  ? selectedParoisseData.couleur
                  : 'var(--c-text-faint)',
                flexShrink: 0,
              }}
            />
            <span
              style={{ flex: 1, color: selectedParoisse ? 'var(--c-text)' : 'var(--c-text-muted)' }}
            >
              {selectedParoisseData ? selectedParoisseData.nom : 'Choisir une paroisse…'}
            </span>
            {/* ChevDown */}
            <svg
              width={14}
              height={14}
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--c-text-muted)"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
          {selectOpen ? (
            <div
              role="listbox"
              aria-label="Choisir une paroisse"
              style={{
                position: 'absolute',
                top: 'calc(100% + 4px)',
                left: 0,
                right: 0,
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 'var(--r-2)',
                boxShadow: 'var(--sh-3)',
                zIndex: 50,
                overflow: 'hidden',
              }}
            >
              <button
                type="button"
                role="option"
                aria-selected={selectedParoisse === ''}
                onClick={() => {
                  setSelectedParoisse('')
                  setValue('paroisseSlug', undefined)
                  setSelectOpen(false)
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  width: '100%',
                  padding: '10px 14px',
                  border: 'none',
                  background: selectedParoisse === '' ? 'var(--c-neutral-100)' : 'transparent',
                  cursor: 'pointer',
                  fontSize: 13.5,
                  color: 'var(--c-text-muted)',
                  textAlign: 'left',
                  borderBottom: '0.5px solid var(--c-divider)',
                }}
              >
                Aucune préférence
              </button>
              {PAROISSES.map((p, i) => (
                <button
                  key={p.slug}
                  type="button"
                  role="option"
                  aria-selected={selectedParoisse === p.slug}
                  onClick={() => {
                    setSelectedParoisse(p.slug)
                    setValue('paroisseSlug', p.slug)
                    setSelectOpen(false)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    width: '100%',
                    padding: '10px 14px',
                    border: 'none',
                    background:
                      selectedParoisse === p.slug ? 'var(--c-neutral-100)' : 'transparent',
                    cursor: 'pointer',
                    fontSize: 13.5,
                    color: 'var(--c-text)',
                    textAlign: 'left',
                    borderBottom:
                      i < PAROISSES.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                  }}
                >
                  <span className="dot" style={{ background: p.couleur, flexShrink: 0 }} />
                  {p.nom}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Consent checkbox */}
      <label
        htmlFor="nl-consent"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 10,
          marginTop: 16,
          fontSize: 12.5,
          lineHeight: 1.5,
          cursor: 'pointer',
        }}
      >
        <input
          id="nl-consent"
          type="checkbox"
          aria-required="true"
          aria-describedby={errors.consentChecked ? 'nl-consent-error' : undefined}
          checked={consentChecked}
          onChange={(e) => {
            const checked = e.target.checked
            setConsentChecked(checked)
            if (checked) setValue('consentChecked', true)
            else setValue('consentChecked', undefined as never)
          }}
          // sr-only — input réel pour clavier/lecteur, présentation déléguée
          // au span ci-dessous. Fix bug B2 : auparavant l'état coché/décoché
          // n'avait aucun signal visuel (consent RGPD non-prouvable côté UI).
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0,0,0,0)',
            whiteSpace: 'nowrap',
            border: 0,
          }}
        />
        {/* Visual checkbox — synced on `consentChecked` state */}
        <span
          aria-hidden="true"
          style={{
            width: 20,
            height: 20,
            borderRadius: 5,
            border: `1.5px solid ${
              errors.consentChecked
                ? 'var(--c-urgent)'
                : consentChecked
                  ? 'var(--c-primary)'
                  : 'var(--c-border-strong)'
            }`,
            background: consentChecked ? 'var(--c-primary)' : 'transparent',
            color: 'var(--c-neutral-50)',
            flexShrink: 0,
            marginTop: 1,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background-color 150ms ease-out, border-color 150ms ease-out',
          }}
        >
          {consentChecked ? (
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : null}
        </span>
        <span style={{ color: 'var(--c-text-secondary)' }}>
          J&apos;accepte de recevoir le digest hebdomadaire et de me désabonner à tout moment.{' '}
          <Link
            href="/mentions-legales#rgpd"
            style={{ color: 'var(--c-secondary)', textDecoration: 'underline' }}
          >
            En savoir plus
          </Link>
        </span>
      </label>
      {errors.consentChecked ? (
        <p
          id="nl-consent-error"
          role="alert"
          style={{ marginTop: 4, fontSize: 12, color: 'var(--c-urgent)' }}
        >
          {errors.consentChecked.message}
        </p>
      ) : null}

      {result?.ok === false ? (
        <p role="alert" style={{ marginTop: 8, fontSize: 13, color: 'var(--c-urgent)' }}>
          {result.error}
        </p>
      ) : null}

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className="btn btn-primary btn-block"
        style={{ marginTop: 14 }}
        aria-label={loading ? 'Envoi en cours…' : "S'inscrire à la newsletter"}
      >
        {/* mail icon */}
        <svg
          width={16}
          height={16}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>{' '}
        {loading ? 'Envoi en cours…' : "M'inscrire"}
      </button>
    </form>
  )
}
