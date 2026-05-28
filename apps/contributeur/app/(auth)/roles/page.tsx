import Link from 'next/link'
import { Check, ChevronLeft, Church, Info } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { Avatar } from '@/components/ui/avatar'
import { StickyBar } from '@/components/shell/c-section'

export const dynamic = 'force-dynamic'

const PAROISSES = [
  {
    slug: 'all',
    n: 'Toutes mes paroisses',
    sub: "5 paroisses affectées · vue d'ensemble",
    c: 'var(--c-primary)',
    on: true,
  },
  {
    slug: 'bethleem',
    n: 'Bethléem',
    sub: 'Curé · accès complet · 12 contributeurs',
    c: 'var(--p-bethleem)',
  },
  {
    slug: 'nde',
    n: 'Notre-Dame des Enfants',
    sub: 'Curé · accès complet · 8 contributeurs',
    c: 'var(--p-nde)',
  },
  {
    slug: 'caissargues',
    n: 'Caissargues',
    sub: 'Curé · accès complet · 4 contributeurs',
    c: 'var(--p-caissargues)',
  },
  {
    slug: 'stpierre',
    n: 'Saint-Pierre',
    sub: 'Curé · accès complet · 6 contributeurs',
    c: 'var(--p-stpierre)',
  },
  {
    slug: 'stcesaire',
    n: 'Saint-Césaire',
    sub: 'Curé · accès complet · 5 contributeurs',
    c: 'var(--p-stcesaire)',
  },
]

export default function RolesPage() {
  return (
    <>
      <main className="contrib-scroll">
        <div
          style={{
            padding: '14px 14px 4px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Link
            href="/login"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <ChevronLeft size={18} />
          </Link>
          <Avatar name="Olivier Martin" size={32} color="var(--p-bethleem)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.1 }}>P. Olivier Martin</div>
            <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
              olivier.martin@nimes-sud…
            </div>
          </div>
        </div>

        <div style={{ padding: '16px 22px 6px' }}>
          <div className="micro" style={{ color: 'var(--c-text-muted)' }}>
            Étape 2 sur 2
          </div>
          <Display size={26} style={{ marginTop: 6 }}>
            Sur quelle paroisse <span className="display-italic">intervenez-vous</span>{' '}
            aujourd&apos;hui ?
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            Votre contenu sera filtré et publié selon ce choix. Vous pourrez en changer à tout
            moment depuis l&apos;en-tête.
          </p>
        </div>

        <div
          style={{
            padding: '10px 16px 6px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {PAROISSES.map((p) => (
            <div
              key={p.slug}
              style={{
                padding: 14,
                borderRadius: 16,
                background: p.on ? p.c : 'var(--c-surface)',
                color: p.on ? '#F4EFE7' : 'var(--c-text)',
                border: p.on ? `1px solid ${p.c}` : '1px solid var(--c-border)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  background: p.on
                    ? 'rgba(255,255,255,0.18)'
                    : `color-mix(in srgb, ${p.c} 14%, transparent)`,
                  color: p.on ? '#F4EFE7' : p.c,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Church size={18} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600, lineHeight: 1.15 }}>{p.n}</div>
                <div
                  style={{
                    fontSize: 10.5,
                    marginTop: 3,
                    opacity: p.on ? 0.85 : 1,
                    color: p.on ? 'rgba(244,239,231,0.85)' : 'var(--c-text-muted)',
                  }}
                >
                  {p.sub}
                </div>
              </div>
              {p.on && <Check size={20} />}
            </div>
          ))}
        </div>

        <div style={{ padding: '16px 16px 8px' }}>
          <div
            className="surface"
            style={{
              padding: 12,
              display: 'flex',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <Info size={16} color="var(--c-primary)" />
            <div
              style={{
                flex: 1,
                fontSize: 11.5,
                color: 'var(--c-text-muted)',
                lineHeight: 1.45,
              }}
            >
              Vous êtes <strong style={{ color: 'var(--c-text)' }}>Prêtre</strong> sur les 5
              paroisses. Toutes les actions sont autorisées.{' '}
              <a
                style={{
                  color: 'var(--c-primary)',
                  textDecoration: 'underline',
                }}
              >
                Changer de rôle
              </a>
            </div>
          </div>
        </div>
      </main>
      <StickyBar
        aboveNav={false}
        left={
          <Link
            href="/login"
            className="btn btn-ghost"
            style={{ padding: '0 14px', textDecoration: 'none' }}
          >
            Annuler
          </Link>
        }
        right={
          <Link
            href="/"
            className="btn btn-primary"
            style={{ flex: 1, maxWidth: 220, textDecoration: 'none' }}
          >
            Entrer →
          </Link>
        }
      />
    </>
  )
}
