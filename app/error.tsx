'use client'

import Link from 'next/link'
import { useEffect } from 'react'

import * as Sentry from '@sentry/nextjs'
import { logClientError } from '@/lib/logger/client'

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function RootError({ error, reset }: Props) {
  useEffect(() => {
    logClientError(error, { boundary: 'root-segment' })
    Sentry.captureException(error, { tags: { boundary: 'root-segment' } })
  }, [error])

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div className="flex flex-col items-center gap-4">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full"
          style={{ background: 'var(--color-surface-raised, rgba(220,80,80,0.10))' }}
          aria-hidden="true"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-50"
            aria-hidden="true"
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>

        <div>
          <h1 className="font-display text-2xl font-semibold">Une erreur est survenue</h1>
          <p className="mt-2 max-w-xs text-sm opacity-60">
            Une erreur est survenue. Notre équipe a été prévenue.
          </p>
          {error.digest ? (
            <p className="mt-1 font-mono text-xs opacity-30">#{error.digest}</p>
          ) : null}
        </div>
      </div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <button
          type="button"
          onClick={reset}
          className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium transition-opacity hover:opacity-80 active:opacity-60"
          style={{
            background: 'var(--color-primary, #7A9E7E)',
            color: 'var(--color-on-primary, #fff)',
          }}
        >
          Réessayer
        </button>
        <Link
          href="/"
          className="flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-medium transition-opacity hover:opacity-80 active:opacity-60"
          style={{ background: 'var(--color-surface-raised, rgba(122,158,126,0.12))' }}
        >
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  )
}
