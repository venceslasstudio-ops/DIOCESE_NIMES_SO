import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Vie de paroisse — Nîmes Sud-Ouest',
  description: 'Décès, intentions et vie sacramentelle des paroisses de Nîmes Sud-Ouest.',
}

const TILES = [
  {
    href: '/vie-paroisse/deces',
    label: 'Décès',
    desc: 'Confions à notre prière',
    color: 'var(--c-violet)',
    bg: 'var(--c-violet-soft)',
  },
]

export default function VieParoissePage() {
  return (
    <div className="par-page">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 0 4px',
        }}
      >
        <Wordmark />
        <span style={{ marginLeft: 'auto' }} className="micro">
          Vie de paroisse
        </span>
      </div>

      <h1 className="par-section-title">Vie de paroisse</h1>
      <p style={{ padding: '0 16px 16px', fontSize: 14, color: 'var(--c-text-muted)' }}>
        Les événements qui rythment la vie sacramentelle de nos paroisses.
      </p>

      <div
        style={{
          padding: '0 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {TILES.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            style={{
              display: 'block',
              padding: 16,
              borderRadius: 'var(--r-4)',
              background: t.bg,
              border: '1px solid var(--c-border)',
              textDecoration: 'none',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 600, color: t.color }}>{t.label}</div>
            <div style={{ fontSize: 13, color: 'var(--c-text-muted)', marginTop: 2 }}>{t.desc}</div>
          </Link>
        ))}
      </div>

      <div
        style={{
          margin: '16px',
          padding: 14,
          borderRadius: 'var(--r-4)',
          background: 'var(--c-neutral-50)',
          border: '1px solid var(--c-border)',
          fontSize: 13,
          color: 'var(--c-text-muted)',
        }}
      >
        Les annonces de mariages et baptêmes ne sont communiquées qu&apos;aux personnes concernées
        via la paroisse.
      </div>
    </div>
  )
}
