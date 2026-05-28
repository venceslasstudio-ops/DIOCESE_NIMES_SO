import type { Metadata } from 'next'
import Link from 'next/link'
import { Wordmark } from '../../components/design-system/primitives'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Communauté — Nîmes Sud-Ouest',
  description: 'Calendrier, annonces et groupes des paroisses de Nîmes Sud-Ouest.',
}

const TILES = [
  {
    href: '/communaute/calendrier',
    label: 'Calendrier',
    desc: 'Messes et événements à venir',
    bg: 'var(--c-violet-soft)',
    color: 'var(--c-violet)',
  },
  {
    href: '/communaute/annonces',
    label: 'Annonces',
    desc: 'Actualité des paroisses',
    bg: 'var(--c-neutral-100)',
    color: 'var(--c-secondary)',
  },
  {
    href: '/communaute/groupes',
    label: 'Groupes',
    desc: 'Chorale, scouts, catéchèse…',
    bg: 'var(--c-or-soft)',
    color: 'var(--c-or)',
  },
  {
    href: '/communaute/contact',
    label: 'Contacter ma paroisse',
    desc: 'Question, demande, témoignage',
    bg: 'var(--c-diocese-orange-soft)',
    color: 'var(--c-diocese-orange)',
  },
]

export default function CommunautePage() {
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
          Communauté
        </span>
      </div>

      <h1 className="par-section-title">Notre communauté</h1>
      <p style={{ padding: '0 16px 16px', fontSize: 14, color: 'var(--c-text-muted)' }}>
        Découvrez les événements, annonces et groupes des 5 paroisses de Nîmes Sud-Ouest.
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
    </div>
  )
}
