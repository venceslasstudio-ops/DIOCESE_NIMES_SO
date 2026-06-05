'use client'

import { useState } from 'react'
import { z } from 'zod'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

const emailSchema = z.email()

function HourglassIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 3h12M6 21h12" />
      <path d="M8 3v3a4 4 0 0 0 8 0V3" />
      <path d="M8 21v-3a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

function MailSentIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3 7 9 7 9-7" />
    </svg>
  )
}

const wrapStyle: React.CSSProperties = {
  minHeight: 'calc(100svh - 72px)',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '32px 24px',
  textAlign: 'center',
  gap: 18,
}

const titleStyle: React.CSSProperties = {
  fontFamily: 'var(--ff-display)',
  fontSize: 'clamp(26px, 7vw, 32px)',
  fontWeight: 500,
  fontStyle: 'italic',
  lineHeight: 1.15,
  letterSpacing: '-0.02em',
  color: 'var(--c-text)',
  margin: 0,
  maxWidth: '22ch',
  textWrap: 'balance',
  fontVariationSettings: '"opsz" 144',
}

const inputStyle: React.CSSProperties = {
  padding: '12px 14px',
  border: '1px solid var(--c-border)',
  borderRadius: 'var(--r-3)',
  background: 'var(--c-surface)',
  fontSize: 14,
  width: '100%',
  boxSizing: 'border-box',
  color: 'var(--c-text)',
  outline: 'none',
}

export default function LienInvalidePage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function resend(e: React.SyntheticEvent) {
    e.preventDefault()
    setError('')

    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setError('Email invalide.')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          source: 'page newsletter',
          consentChecked: true,
        }),
      })
      if (res.ok) {
        setSent(true)
      } else {
        const json: { error?: string } = await res.json()
        setError(json.error ?? 'Une erreur est survenue.')
      }
    } catch {
      setError('Impossible de contacter le serveur.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={wrapStyle}>
      <div
        style={{
          width: 88,
          height: 88,
          borderRadius: '50%',
          background: 'var(--c-or-soft)',
          color: 'var(--c-or)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        <HourglassIcon />
      </div>
      <h1 style={titleStyle}>Lien expiré ou invalide</h1>
      <p
        style={{
          color: 'var(--c-text-muted)',
          fontSize: 14,
          lineHeight: 1.55,
          maxWidth: '42ch',
          margin: 0,
        }}
      >
        Le lien de confirmation a expiré (valable 24 h) ou est invalide. Saisis ton email pour
        recevoir un nouveau lien.
      </p>

      {sent ? (
        <div
          role="status"
          aria-live="polite"
          style={{
            marginTop: 8,
            padding: '12px 16px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-primary-soft)',
            color: 'var(--c-primary)',
            fontSize: 14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <MailSentIcon />
          Un nouveau lien a été envoyé. Vérifie ta boîte mail.
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            void resend(e)
          }}
          noValidate
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            marginTop: 8,
            width: '100%',
            maxWidth: 360,
          }}
        >
          <label
            htmlFor="nl-resend-email"
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--c-text-muted)',
              textAlign: 'left',
            }}
          >
            Email
          </label>
          <input
            id="nl-resend-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
            }}
            aria-describedby={error ? 'nl-resend-error' : undefined}
            style={inputStyle}
            required
          />
          {error ? (
            <p
              id="nl-resend-error"
              role="alert"
              style={{ fontSize: 13, color: 'var(--c-urgent)', margin: 0 }}
            >
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', minHeight: 48, opacity: loading ? 0.6 : 1 }}
          >
            {loading ? 'Envoi en cours…' : 'Renvoyer le lien'}
          </button>
        </form>
      )}

      <Link
        href="/"
        style={{
          marginTop: 12,
          fontSize: 13,
          color: 'var(--c-text-muted)',
          textDecoration: 'underline',
          textUnderlineOffset: 3,
        }}
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  )
}
