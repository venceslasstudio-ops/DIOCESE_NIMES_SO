'use client'

import { use, useState } from 'react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams: Promise<{ token?: string; email?: string }>
}

function MailOffIcon({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 5h18v14H3z" opacity="0.5" />
      <path d="m3 7 9 7 9-7" opacity="0.5" />
      <path d="m4 4 16 16" strokeWidth="2" />
    </svg>
  )
}

function AlertIcon({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16v.5" />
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

const iconBoxStyle = (bg: string, fg: string): React.CSSProperties => ({
  width: 88,
  height: 88,
  borderRadius: '50%',
  background: bg,
  color: fg,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
})

const titleStyle: React.CSSProperties = {
  fontFamily: 'var(--ff-display)',
  fontSize: 'clamp(26px, 7vw, 32px)',
  fontWeight: 500,
  lineHeight: 1.15,
  letterSpacing: '-0.02em',
  color: 'var(--c-text)',
  margin: 0,
  maxWidth: '20ch',
  textWrap: 'balance',
  fontVariationSettings: '"opsz" 144',
}

const bodyStyle: React.CSSProperties = {
  color: 'var(--c-text-muted)',
  fontSize: 14,
  lineHeight: 1.55,
  maxWidth: '38ch',
  margin: 0,
}

export default function DesabonnementPage({ searchParams }: PageProps) {
  const params = use(searchParams)
  const { token, email } = params

  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/newsletter/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ token, email }),
      })
      const json = (await res.json()) as { ok?: boolean; error?: string }
      if (res.ok && json.ok) {
        setDone(true)
      } else {
        setError(json.error ?? 'Une erreur est survenue. Réessayez ou contactez-nous.')
      }
    } catch {
      setError('Impossible de contacter le serveur.')
    } finally {
      setLoading(false)
    }
  }

  if (!token || !email) {
    return (
      <main style={wrapStyle}>
        <div style={iconBoxStyle('var(--c-rouge-soft)', 'var(--c-urgent)')} aria-hidden="true">
          <AlertIcon />
        </div>
        <h1 style={titleStyle}>Lien invalide</h1>
        <p style={bodyStyle}>Ce lien de désabonnement a expiré ou n&apos;est plus valide.</p>
        <Link href="/" className="btn btn-primary" style={{ paddingInline: 28 }}>
          Retour à l&apos;accueil
        </Link>
      </main>
    )
  }

  if (done) {
    return (
      <main style={wrapStyle}>
        <div
          style={iconBoxStyle('var(--c-neutral-100)', 'var(--c-text-secondary)')}
          aria-hidden="true"
        >
          <MailOffIcon />
        </div>
        <h1 style={titleStyle}>Désabonnement confirmé</h1>
        <p style={bodyStyle}>
          Vous ne recevrez plus le digest. Vous pouvez vous réinscrire à tout moment.
        </p>
        <Link href="/newsletter" className="btn btn-primary" style={{ paddingInline: 28 }}>
          Se réinscrire
        </Link>
        <Link
          href="/"
          style={{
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

  return (
    <main style={wrapStyle}>
      <div style={iconBoxStyle('var(--c-rouge-soft)', 'var(--c-urgent)')} aria-hidden="true">
        <MailOffIcon />
      </div>
      <h1 style={titleStyle}>Confirmer le désabonnement</h1>
      <p style={bodyStyle}>
        Confirmez pour ne plus recevoir la newsletter de la Paroisse Nîmes Sud-Ouest.
      </p>

      {error ? (
        <p role="alert" style={{ ...bodyStyle, color: 'var(--c-urgent)' }}>
          {error}
        </p>
      ) : null}

      <button
        type="button"
        onClick={() => {
          void confirm()
        }}
        disabled={loading}
        className="btn btn-urgent"
        style={{
          paddingInline: 28,
          minHeight: 48,
          opacity: loading ? 0.6 : 1,
        }}
      >
        {loading ? 'Traitement…' : 'Confirmer le désabonnement'}
      </button>

      <Link
        href="/"
        style={{
          fontSize: 13,
          color: 'var(--c-text-muted)',
          textDecoration: 'underline',
          textUnderlineOffset: 3,
        }}
      >
        Annuler, garder l&apos;inscription
      </Link>
    </main>
  )
}
