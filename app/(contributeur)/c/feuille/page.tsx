import {
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  StatusBar,
  StatusChip,
  type ParishSlug,
  type Status,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Feuille paroissiale' }

interface Edition {
  p: ParishSlug
  n: string
  time: string
  size: string
  pages: number
  st: Status
  note?: string
}

const OTHERS: Edition[] = [
  {
    p: 'nde-short',
    n: 'Notre-Dame des Enfants',
    time: '09:18',
    size: '1.3 Mo',
    pages: 4,
    st: 'published',
  },
  {
    p: 'stpierre',
    n: 'Saint-Pierre',
    time: '09:21',
    size: '1.5 Mo',
    pages: 4,
    st: 'published',
  },
  {
    p: 'stcesaire',
    n: 'Saint-Césaire',
    time: '09:24',
    size: '1.2 Mo',
    pages: 4,
    st: 'published',
  },
  {
    p: 'caissargues',
    n: 'Caissargues',
    time: '·',
    size: '·',
    pages: 2,
    st: 'draft',
    note: 'Sections non configurées',
  },
]

export default async function FeuillePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, { nextPath: '/c/feuille' })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c"
        title="Feuille paroissiale"
        subtitle="Semaine 20 · 5 éditions générées"
        action={
          <button
            type="button"
            aria-label="Configuration"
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
            <I.gear size={15} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        {/* Week selector */}
        <div style={{ padding: '0 14px 14px' }}>
          <div
            className="surface"
            style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <button
              type="button"
              aria-label="Semaine précédente"
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'var(--c-bg-2)',
                border: 'none',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <I.chevronLeft size={13} />
            </button>
            <div style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--ff-display)', fontSize: 15, fontWeight: 500 }}>
                Semaine 20
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                Du 12 au 18 mai 2026 · Pentecôte
              </div>
            </div>
            <button
              type="button"
              aria-label="Semaine suivante"
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                background: 'var(--c-bg-2)',
                border: 'none',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <I.chevronRight size={13} />
            </button>
          </div>
        </div>

        {/* Featured edition with preview */}
        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '0 16px 8px' }}>
          Bethléem · édition principale
        </div>
        <div style={{ padding: '0 14px 14px' }}>
          <article className="surface" style={{ overflow: 'hidden' }}>
            {/* PDF preview mock */}
            <div
              style={{
                height: 220,
                background: 'var(--c-bg-2)',
                backgroundImage:
                  'linear-gradient(180deg, #fff 0%, #fff 70%, transparent 100%), repeating-linear-gradient(0deg, transparent, transparent 12px, rgba(28,50,45,0.04) 12px, rgba(28,50,45,0.04) 13px)',
                position: 'relative',
                padding: '20px 18px',
                borderBottom: '1px solid var(--c-border)',
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 12,
                  color: 'var(--c-primary)',
                  textTransform: 'uppercase',
                  letterSpacing: 1.5,
                  marginBottom: 4,
                }}
              >
                Bethléem
              </div>
              <div
                style={{
                  fontFamily: 'var(--ff-display)',
                  fontSize: 22,
                  color: 'var(--c-primary)',
                  fontWeight: 500,
                  marginBottom: 10,
                }}
              >
                Pentecôte · 18 mai 2026
              </div>
              <div style={{ height: 1, background: 'var(--c-primary)', marginBottom: 8 }} />
              <div style={{ fontSize: 8.5, color: 'var(--c-text-muted)', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--c-text)' }}>Messes du week-end</strong>
                <br />
                Sam. 17 · 18:30 · Bethléem
                <br />
                Dim. 18 · 09:30 · Bethléem
                <br />
                Dim. 18 · 11:00 · Bethléem
                <br />
                <br />
                <strong style={{ color: 'var(--c-text)' }}>Intentions</strong>
                <br />
                Pour Jeanne Boyer, fidèle catéchiste…
              </div>
              <div
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  padding: '3px 8px',
                  borderRadius: 4,
                  background: 'var(--c-or-soft)',
                  fontSize: 9,
                  fontWeight: 700,
                  color: 'var(--c-or-deep)',
                  letterSpacing: 0.4,
                }}
              >
                A5 · 4 PAGES
              </div>
            </div>

            <div style={{ padding: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>
                    Édition générée automatiquement
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                    Aujourd&apos;hui · 09:14 · 1.4 Mo
                  </div>
                </div>
                <StatusChip status="published" />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1, height: 44, fontSize: 12.5 }}
                >
                  <I.download size={14} /> Télécharger
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ flex: 1, height: 44, fontSize: 12.5 }}
                >
                  <I.refresh size={14} /> Régénérer
                </button>
              </div>
            </div>
          </article>
        </div>

        {/* Other parishes */}
        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px 8px' }}>
          Autres paroisses · semaine 20
        </div>
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {OTHERS.map((e, i) => (
            <article
              key={i}
              className="surface"
              style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}
            >
              <div
                style={{
                  width: 44,
                  height: 56,
                  borderRadius: 6,
                  background: 'var(--c-surface-3)',
                  border: '1px solid var(--c-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <I.doc size={18} color="var(--c-text-muted)" />
                <span
                  style={{
                    fontSize: 8,
                    fontFamily: 'var(--ff-mono)',
                    color: 'var(--c-text-mute2)',
                    marginTop: 2,
                  }}
                >
                  PDF
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 6,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 600 }}>{e.n}</div>
                    <div
                      style={{
                        display: 'flex',
                        gap: 4,
                        marginTop: 4,
                        alignItems: 'center',
                      }}
                    >
                      <ParishChip slug={e.p} small />
                    </div>
                  </div>
                  <StatusChip status={e.st} />
                </div>
                <div style={{ fontSize: 10, color: 'var(--c-text-muted)', marginTop: 6 }}>
                  {e.note ?? `${e.pages} pages · ${e.size} · généré ${e.time}`}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div style={{ padding: '20px 14px 24px' }}>
          <div className="surface-cream" style={{ padding: 12, display: 'flex', gap: 10 }}>
            <I.info size={14} color="var(--c-primary)" />
            <div style={{ fontSize: 11, color: 'var(--c-secondary)', lineHeight: 1.5 }}>
              Génération auto chaque jeudi à 09:00. Les modifications de dernière minute déclenchent
              une régénération automatique des éditions concernées.
            </div>
          </div>
        </div>
      </div>

      <CNavbar active="profil" role={uiRole} badge={{}} />
    </CFrame>
  )
}
