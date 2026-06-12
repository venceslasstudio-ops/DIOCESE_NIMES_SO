import type { Metadata } from 'next'
import Link from 'next/link'
import { I, ChevRight, WifiOff } from '@/components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Hors ligne',
  description: 'Vous êtes hors ligne. Certains contenus restent accessibles.',
}

export default function OfflinePage() {
  return (
    <div
      style={{
        padding: '32px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        minHeight: '100dvh',
      }}
    >
      {/* Bannière hors connexion */}
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 'var(--r-3)',
          background: 'var(--c-or-soft)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <WifiOff size={18} color="var(--c-or)" aria-hidden="true" />
        <span style={{ fontSize: 13, fontWeight: 500 }}>Hors connexion</span>
      </div>

      {/* Hero centré */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          marginTop: 24,
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text-muted)',
          }}
          aria-hidden="true"
        >
          <I.candle size={56} />
        </div>

        <h1
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 24,
            fontWeight: 600,
            lineHeight: 1.1,
            letterSpacing: '-0.02em',
            color: 'var(--c-text)',
            margin: 0,
            textAlign: 'center',
          }}
        >
          Vous êtes hors connexion
        </h1>

        <p
          style={{
            textAlign: 'center',
            color: 'var(--c-text-muted)',
            fontSize: 14,
            maxWidth: 280,
            margin: 0,
          }}
        >
          Voici ce qui reste disponible depuis votre appareil&nbsp;:
        </p>
      </div>

      {/* Liste des cartes disponibles hors ligne */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {(
          [
            { ic: 'home', href: '/', t: 'Accueil', d: 'Dernière version chargée' },
            { ic: 'book', href: '/prier', t: 'Lectures du jour', d: 'Mises en cache 24 h' },
          ] as const
        ).map((c) => {
          const Ic = I[c.ic]
          return (
            <Link
              key={c.t}
              href={c.href}
              style={{
                display: 'flex',
                gap: 12,
                alignItems: 'center',
                padding: 14,
                borderRadius: 'var(--r-3)',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-neutral-100)',
                  color: 'var(--c-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <Ic size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{c.t}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{c.d}</div>
              </div>
              <ChevRight size={18} color="var(--c-text-muted)" aria-hidden="true" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
