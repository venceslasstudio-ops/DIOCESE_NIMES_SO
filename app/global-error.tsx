'use client'

import { useEffect } from 'react'

import * as Sentry from '@sentry/nextjs'
import { logClientError } from '@/lib/logger/client'

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: Props) {
  useEffect(() => {
    logClientError(error, { boundary: 'global' })
    Sentry.captureException(error, { tags: { boundary: 'global' } })
  }, [error])

  return (
    <html lang="fr">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Erreur critique — Paroisse Nîmes Sud-Ouest</title>
        <style>{`
          body { margin: 0; font-family: system-ui, sans-serif; background: #0F1610; color: #e8efe9; }
          .wrap { display: flex; flex-direction: column; align-items: center; justify-content: center;
                  min-height: 100vh; gap: 2rem; padding: 2rem; text-align: center; }
          h1 { font-size: 1.5rem; font-weight: 600; margin: 0; }
          p { font-size: 0.875rem; opacity: 0.6; max-width: 20rem; margin: 0; }
          .btns { display: flex; flex-direction: column; gap: 0.75rem; width: 100%; max-width: 18rem; }
          button, a { display: flex; align-items: center; justify-content: center;
                      border: none; border-radius: 1rem; padding: 0.75rem 1.25rem;
                      font-size: 0.875rem; font-weight: 500; cursor: pointer; text-decoration: none;
                      transition: opacity 0.15s; }
          button:hover, a:hover { opacity: 0.8; }
          .primary { background: #7A9E7E; color: #fff; }
          .secondary { background: rgba(122,158,126,0.12); color: #e8efe9; }
          code { font-size: 0.7rem; opacity: 0.3; font-family: monospace; }
        `}</style>
      </head>
      <body>
        <div
          className="wrap"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '100vh',
            gap: '2rem',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                background: 'rgba(220,80,80,0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ opacity: 0.5 }}
                aria-hidden="true"
              >
                <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: 600, margin: 0 }}>
                Une erreur est survenue
              </h1>
              <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', opacity: 0.6 }}>
                Une erreur est survenue. Notre équipe a été prévenue.
              </p>
              {error.digest ? (
                <code style={{ fontSize: '0.7rem', opacity: 0.3 }}>#{error.digest}</code>
              ) : null}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              width: '100%',
              maxWidth: '18rem',
            }}
          >
            <button
              type="button"
              onClick={reset}
              style={{
                background: '#7A9E7E',
                color: '#fff',
                border: 'none',
                borderRadius: '1rem',
                padding: '0.75rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Réessayer
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                background: 'rgba(122,158,126,0.12)',
                color: '#e8efe9',
                borderRadius: '1rem',
                padding: '0.75rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                textDecoration: 'none',
                textAlign: 'center',
              }}
            >
              Retour à l&apos;accueil
            </a>
          </div>
        </div>
      </body>
    </html>
  )
}
