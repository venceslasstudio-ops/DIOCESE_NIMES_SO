import { Bell, ChevronRight, TriangleAlert } from 'lucide-react'
import { Toggle } from '@/components/ui/toggle'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const BRANDING = [
  { l: "Nom de l'application", v: 'Nîmes Sud-Ouest' },
  { l: 'Description', v: 'Ensemble paroissial · 5 paroisses' },
  { l: 'Logo', v: 'logo-cercle.png' },
  { l: 'Couleur primaire', v: '#1C322D', swatch: '#1C322D' },
  { l: 'Police titres', v: 'Playfair Display' },
] as const

const PAROISSES = [
  { n: 'Bethléem', c: 'var(--p-bethleem)', st: 'Active · 312 paroissiens' },
  { n: 'Notre-Dame des Enfants', c: 'var(--p-nde)', st: 'Active · 284 paroissiens' },
  { n: 'Saint-Pierre', c: 'var(--p-stpierre)', st: 'Active · 198 paroissiens' },
  { n: 'Saint-Césaire', c: 'var(--p-stcesaire)', st: 'Active · 156 paroissiens' },
  { n: 'Caissargues', c: 'var(--p-caissargues)', st: 'Active · 122 paroissiens' },
]

const INTEG = [
  { l: 'Resend', s: "Envoi d'emails · 98.4% delivrabilité", st: 'OK', off: false },
  { l: 'Meilisearch', s: 'Recherche · index 14 ms', st: 'OK', off: false },
  { l: 'Plausible', s: 'Analytics · 1 248 visiteurs/sem.', st: 'OK', off: false },
  {
    l: 'WordPress diocèse',
    s: 'Sync · 12 items poussés ce matin',
    st: 'OK',
    off: false,
  },
  { l: 'Supabase Storage', s: '284 Mo / 5 Go', st: 'OK', off: false },
  {
    l: 'Whisper API',
    s: 'Transcription audio homélies',
    st: 'OFF',
    off: true,
  },
]

export default function ParametresPage() {
  return (
    <>
      <CTopBar
        back
        title="Paramètres globaux"
        subtitle="Super-admin uniquement"
        user={{ name: 'Yves Vidal', color: 'var(--c-tertiary-2)' }}
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        {/* Maintenance */}
        <div style={{ padding: '0 14px 14px' }}>
          <div
            className="surface"
            style={{ padding: 14, borderLeft: '3px solid var(--c-tertiary-2)' }}
          >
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
                  <TriangleAlert size={14} color="var(--c-tertiary-2)" /> Mode maintenance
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
              <Toggle />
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
                <span
                  style={{
                    display: 'inline-flex',
                    gap: 6,
                    alignItems: 'center',
                  }}
                >
                  {'swatch' in r && r.swatch && (
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 4,
                        background: r.swatch,
                        border: '1px solid var(--c-border)',
                      }}
                    />
                  )}
                  <span
                    style={{
                      fontSize: 11,
                      color: 'var(--c-text-muted)',
                      fontFamily: 'swatch' in r && r.swatch ? 'var(--ff-mono)' : 'inherit',
                    }}
                  >
                    {r.v}
                  </span>
                  <ChevronRight size={12} color="var(--c-text-mute2)" />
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
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: p.c,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{p.n}</div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 1,
                    }}
                  >
                    {p.st}
                  </div>
                </div>
                <ChevronRight size={13} color="var(--c-text-mute2)" />
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Intégrations
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {INTEG.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  padding: '12px 0',
                  borderBottom: i < INTEG.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 1,
                    }}
                  >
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
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginTop: 2,
                  }}
                >
                  Sur 1 248 paroissiens · 88% optés
                </div>
              </div>
              <span
                className="chip"
                style={{
                  background: 'var(--c-sage-soft)',
                  color: 'var(--c-primary)',
                }}
              >
                actif
              </span>
            </div>
            <button className="btn btn-secondary btn-block" style={{ height: 38, fontSize: 11 }}>
              <Bell size={13} /> Tester un envoi global
            </button>
          </div>
        </div>
      </main>
    </>
  )
}
