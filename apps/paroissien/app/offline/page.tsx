import type { Metadata } from 'next'
import Link from 'next/link'

import {
  IconWifiOff,
  IconHome,
  IconCandle,
  IconChevRight,
} from '../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Hors ligne',
  description: 'Vous êtes hors ligne. Certains contenus restent accessibles.',
}

export default function OfflinePage() {
  const cards: { Icon: typeof IconHome; href: string; title: string; desc: string }[] = [
    { Icon: IconHome, href: '/', title: 'Accueil', desc: 'Dernière version chargée' },
    { Icon: IconCandle, href: '/prier', title: 'Lectures du jour', desc: 'Mises en cache 24 h' },
  ]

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
        <IconWifiOff size={18} color="var(--c-or)" />
        <span style={{ fontSize: 13, fontWeight: 500 }}>Hors connexion</span>
      </div>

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
          <IconCandle size={56} />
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
          Tu es hors connexion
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
          Voici ce qui reste disponible depuis ton appareil&nbsp;:
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cards.map(({ Icon, href, title, desc }) => (
          <Link
            key={title}
            href={href}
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
              <Icon size={22} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{title}</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{desc}</div>
            </div>
            <IconChevRight size={18} color="var(--c-text-muted)" />
          </Link>
        ))}
      </div>
    </div>
  )
}
