import { CFrame, CNavbar, CTopBar, StatusBar } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { DemoBanner } from '@/components/contributeur/demo-banner'

import { requireContributorAccess } from '@/lib/contributeur/require-access'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Paramètres globaux' }

const BRANDING = [
  { l: "Nom de l'application", v: 'Nîmes Sud-Ouest' },
  { l: 'Description', v: 'Ensemble paroissial · 5 paroisses' },
  { l: 'Logo', v: 'logo-cercle.png' },
  { l: 'Couleur primaire', v: '#0B1220', swatch: '#0B1220' },
  { l: 'Police titres', v: 'Pile système + Instrument Serif' },
]

const PAROISSES = [
  {
    n: 'Bethléem',
    c: 'var(--p-bethleem)',
    st: 'Active · 312 paroissiens',
  },
  {
    n: 'Notre-Dame des Enfants',
    c: 'var(--p-nde)',
    st: 'Active · 284 paroissiens',
  },
  { n: 'Saint-Pierre', c: 'var(--p-stpierre)', st: 'Active · 198 paroissiens' },
  { n: 'Saint-Césaire', c: 'var(--p-stcesaire)', st: 'Active · 156 paroissiens' },
  { n: 'Caissargues', c: 'var(--p-caissargues)', st: 'Active · 122 paroissiens' },
]

const INTEGRATIONS = [
  { l: 'Resend', s: "Envoi d'emails · 98.4% delivrabilité", st: 'OK' },
  { l: 'Meilisearch', s: 'Recherche · index 14 ms', st: 'OK' },
  { l: 'Plausible', s: 'Analytics · 1 248 visiteurs/sem.', st: 'OK' },
  { l: 'WordPress diocèse', s: 'Sync · 12 items poussés ce matin', st: 'OK' },
  { l: 'Supabase Storage', s: '284 Mo / 5 Go', st: 'OK' },
  { l: 'Whisper API', s: 'Transcription audio homélies', st: 'OFF', off: true },
]

export default async function ParametresPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  const { uiRole } = await requireContributorAccess(role, {
    roles: ['super'],
    nextPath: '/c/parametres',
  })
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role={uiRole}
        back="/c/profil"
        title="Paramètres globaux"
        subtitle="Super-admin uniquement"
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <DemoBanner />
        {/* Maintenance */}
        <div style={{ padding: '0 14px 14px' }}>
          <div className="surface" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 11,
              }}
            >
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <I.warning size={14} color="var(--c-tertiary-2)" /> Mode maintenance
                </div>
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    marginTop: 4,
                    lineHeight: 1.45,
                  }}
                >
                  Affiche une page dédiée aux paroissiens. Les contributeurs gardent l&apos;accès
                  complet.
                </div>
              </div>
              <div className="toggle">
                <div className="knob" />
              </div>
            </div>
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '0 16px 8px' }}>
          Branding
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {BRANDING.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < BRANDING.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 12.5 }}>{r.l}</span>
                <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                  {r.swatch ? (
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 4,
                        background: r.swatch,
                        border: '1px solid var(--c-border)',
                      }}
                    />
                  ) : null}
                  <span
                    style={{
                      fontSize: 11,
                      color: 'var(--c-text-muted)',
                      fontFamily: r.swatch ? 'var(--ff-mono)' : 'inherit',
                    }}
                  >
                    {r.v}
                  </span>
                  <I.chevronRight size={12} color="var(--c-text-mute2)" />
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Paroisses
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {PAROISSES.map((p, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  padding: '12px 0',
                  borderBottom: i < PAROISSES.length - 1 ? '1px solid var(--c-border)' : 'none',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span style={{ width: 10, height: 10, borderRadius: 999, background: p.c }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.n}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 1 }}>
                    {p.st}
                  </div>
                </div>
                <I.chevronRight size={13} color="var(--c-text-mute2)" />
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Intégrations
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {INTEGRATIONS.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  padding: '12px 0',
                  borderBottom: i < INTEGRATIONS.length - 1 ? '1px solid var(--c-border)' : 'none',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: r.off ? 'var(--c-text-mute2)' : 'var(--c-sage)',
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{r.l}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 1 }}>
                    {r.s}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: r.off ? 'var(--c-text-mute2)' : 'var(--c-sage)',
                    fontFamily: 'var(--ff-mono)',
                  }}
                >
                  {r.st}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Notifications push
        </div>
        <div style={{ padding: '0 14px 24px' }}>
          <div className="surface" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>1 098 abonnés push</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                  Sur 1 248 paroissiens · 88% optés
                </div>
              </div>
              <span
                className="chip"
                style={{ background: 'var(--c-sage-soft)', color: 'var(--c-primary)' }}
              >
                actif
              </span>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-block"
              style={{ height: 38, fontSize: 11 }}
            >
              <I.bell size={13} /> Tester un envoi global
            </button>
          </div>
        </div>
      </div>

      <CNavbar active="profil" role={uiRole} badge={{}} />
    </CFrame>
  )
}
