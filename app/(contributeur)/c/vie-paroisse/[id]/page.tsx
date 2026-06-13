import {
  CFrame,
  CSecH,
  CTopBar,
  Display,
  ParishChip,
  StatusBar,
  StatusChip,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Fiche décès' }

const SUIVI = [
  { l: 'Statut', v: <StatusChip status="published" /> },
  {
    l: 'Famille notifiée',
    v: (
      <span
        style={{
          display: 'inline-flex',
          gap: 4,
          alignItems: 'center',
          fontSize: 11,
          color: 'var(--c-sage)',
        }}
      >
        <I.check size={12} /> Le 14 mai
      </span>
    ),
  },
  {
    l: 'Publication app',
    v: <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>15 mai · 09:00</span>,
  },
  {
    l: 'Inclus dans feuille',
    v: <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>St-Pierre · sem. 20</span>,
  },
  {
    l: 'Contact urgence',
    v: (
      <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
        Catherine B. · 06 23 45 67 89
      </span>
    ),
  },
  {
    l: 'Vues',
    v: <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>412 · 38 condoléances</span>,
  },
]

export default async function DecesViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const { id } = await params
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, { nextPath: `/c/vie-paroisse/${id}` })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c"
        title="Fiche décès"
        subtitle="Publié il y a 2 j · 412 vues"
        action={
          <button
            type="button"
            aria-label="Plus d'actions"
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
            <I.kebab size={16} />
          </button>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        <div style={{ padding: '0 16px' }}>
          <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
            Aperçu paroissien
          </div>
          <div
            style={{
              background: 'var(--c-surface)',
              borderRadius: 16,
              overflow: 'hidden',
              border: '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                height: 180,
                background: 'var(--c-bg-2)',
                backgroundImage:
                  'repeating-linear-gradient(135deg, var(--c-bg-2), var(--c-bg-2) 10px, var(--c-surface-3) 10px, var(--c-surface-3) 20px)',
                display: 'grid',
                placeItems: 'center',
                position: 'relative',
              }}
            >
              <div style={{ position: 'absolute', top: 12, left: 12 }}>
                <ParishChip slug="stpierre" small />
              </div>
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.7)',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--ff-display)',
                  fontSize: 28,
                  color: 'var(--c-primary)',
                  fontWeight: 500,
                }}
              >
                JB
              </div>
            </div>

            <div style={{ padding: 18 }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '3px 10px',
                  borderRadius: 999,
                  background: 'var(--c-bg-2)',
                  color: 'var(--c-text-muted)',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 0.06,
                  textTransform: 'uppercase',
                  marginBottom: 10,
                }}
              >
                <I.cross size={11} /> Dans la prière
              </div>
              <Display size={22}>
                Jeanne <span className="display-italic">Boyer</span>
              </Display>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 6 }}>
                <span style={{ fontFamily: 'var(--ff-mono)' }}>1934 · 2026</span> · 92 ans
              </div>
              <div style={{ height: 1, background: 'var(--c-border)', margin: '14px 0' }} />
              <div style={{ fontSize: 12.5, lineHeight: 1.55, color: 'var(--c-text)' }}>
                Catéchiste pendant 40 ans à Saint-Pierre, Jeanne a accompagné des générations
                d&apos;enfants vers la première communion. Elle laisse derrière elle son mari
                Jacques, ses 4 enfants et ses 11 petits-enfants…
              </div>
            </div>
          </div>

          <CSecH title="Obsèques" />
          <div className="surface-sage" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                gap: 11,
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <I.calendar size={16} color="var(--c-primary)" />
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Vendredi 17 mai 2026 · 14:30</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-secondary)' }}>
                  Église Saint-Pierre, Nîmes
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{
                  height: 36,
                  flex: 1,
                  fontSize: 11,
                  padding: '0 12px',
                  background: 'var(--c-surface)',
                  borderColor: 'var(--c-border)',
                }}
              >
                <I.mapPin size={13} /> Itinéraire
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                style={{
                  height: 36,
                  flex: 1,
                  fontSize: 11,
                  padding: '0 12px',
                  background: 'var(--c-surface)',
                  borderColor: 'var(--c-border)',
                }}
              >
                <I.calendar size={13} /> Mon agenda
              </button>
            </div>
          </div>

          <CSecH title="Suivi" />
          <div className="surface" style={{ padding: '0 14px' }}>
            {SUIVI.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '11px 0',
                  borderBottom: i < SUIVI.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>{r.l}</span>
                {r.v}
              </div>
            ))}
          </div>

          <div style={{ padding: '16px 0 24px', display: 'flex', gap: 6 }}>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }}>
              Modifier
            </button>
            <button type="button" className="btn btn-secondary" style={{ flex: 1 }}>
              <I.download size={13} /> PDF
            </button>
          </div>
        </div>
      </div>
    </CFrame>
  )
}
