'use client'

import Link from 'next/link'
import { useEffect } from 'react'

import { logClientError } from '@/lib/logger/client'

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function PayloadError({ error, reset }: Props) {
  useEffect(() => {
    logClientError(error, { boundary: 'payload-admin' })
  }, [error])

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '60vh',
        gap: '1.5rem',
        padding: '2rem',
        textAlign: 'center',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <div>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
          Erreur dans l&apos;interface d&apos;administration
        </h1>
        <p style={{ fontSize: '0.875rem', opacity: 0.6, marginTop: '0.5rem' }}>
          Une erreur s&apos;est produite dans le tableau de bord. L&apos;équipe technique a été
          notifiée.
        </p>
        {error.digest ? (
          <code style={{ fontSize: '0.7rem', opacity: 0.3 }}>#{error.digest}</code>
        ) : null}
      </div>
      <div style={{ display: 'flex', gap: '0.75rem' }}>
        <button
          type="button"
          onClick={reset}
          style={{
            background: '#9C3800',
            color: '#fff',
            border: 'none',
            borderRadius: '0.5rem',
            padding: '0.5rem 1rem',
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          Réessayer
        </button>
        <Link
          href="/admin"
          style={{
            background: 'var(--c-neutral-100, #f1f5f9)',
            borderRadius: '0.5rem',
            padding: '0.5rem 1rem',
            fontSize: '0.875rem',
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          Tableau de bord
        </Link>
      </div>
    </div>
  )
}
