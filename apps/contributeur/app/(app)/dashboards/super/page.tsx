import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { KpiTile } from '@/components/ui/kpi-tile'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const BAR_DATA = [34, 48, 56, 39, 88, 92, 64]
const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const PAROISSES = [
  { n: 'Bethléem', c: 'var(--p-bethleem)', v: 412, pct: 100 },
  { n: 'Notre-Dame des Enfants', c: 'var(--p-nde)', v: 318, pct: 77 },
  { n: 'Saint-Pierre', c: 'var(--p-stpierre)', v: 245, pct: 60 },
  { n: 'Saint-Césaire', c: 'var(--p-stcesaire)', v: 168, pct: 41 },
  { n: 'Caissargues', c: 'var(--p-caissargues)', v: 105, pct: 25 },
]

const SYSTEM = [
  { l: 'Sync WordPress diocèse', v: 'OK · 12 items poussés', c: 'var(--c-sage)' },
  { l: 'Resend (emails)', v: 'OK · 98.4% delivrabilité', c: 'var(--c-sage)' },
  { l: 'Meilisearch', v: 'OK · index 14 ms', c: 'var(--c-sage)' },
  { l: 'Backup quotidien', v: 'OK · 04:02 ce matin', c: 'var(--c-sage)' },
  { l: 'Worker push', v: 'Lent · 2 retries', c: 'var(--c-tertiary-2)' },
]

export default function DashboardSuperPage() {
  return (
    <>
      <CTopBar badge={1} user={{ name: 'Yves Vidal', color: 'var(--c-tertiary-2)' }} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <RoleBadge role="super" />
          </div>
          <Display size={26}>
            Pilotage <span className="display-italic">hebdo</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            Semaine du 12 au 18 mai 2026 — vue d&apos;ensemble des 5 paroisses.
          </p>
        </section>

        <div
          style={{
            padding: '10px 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 8,
          }}
        >
          <KpiTile
            label="Paroissiens connectés"
            value="1 248"
            sub="+12% sem."
            accent="var(--c-primary)"
          />
          <KpiTile label="Intentions reçues" value="87" sub="↑ 23" accent="var(--c-or)" />
          <KpiTile
            label="Annonces publiées"
            value="34"
            sub="22 paroisse / 12 diocèse"
            accent="var(--c-primary)"
          />
          <KpiTile
            label="Signalements"
            value="3"
            sub="2 traités · 1 ouvert"
            accent="var(--c-warning)"
          />
        </div>

        <CSecH title="Engagement par jour" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: 16 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 6,
                height: 90,
              }}
            >
              {BAR_DATA.map((h, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: `${h}%`,
                      borderRadius: 4,
                      background: i === 5 ? 'var(--c-primary)' : 'var(--c-sage)',
                    }}
                  />
                  <span style={{ fontSize: 9, color: 'var(--c-text-muted)' }}>{DAY_LABELS[i]}</span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: 'var(--c-text-muted)' }}>
              Pic samedi (préparation messe) —{' '}
              <strong style={{ color: 'var(--c-text)' }}>1 432 sessions</strong>
            </div>
          </div>
        </div>

        <CSecH title="Par paroisse" />
        <div style={{ padding: '0 16px 8px' }}>
          <div className="surface" style={{ padding: '4px 14px' }}>
            {PAROISSES.map((p, i) => (
              <div
                key={i}
                style={{
                  padding: '11px 0',
                  borderBottom: i < 4 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 5,
                  }}
                >
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: p.c,
                      }}
                    />
                    {p.n}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      fontFamily: 'var(--ff-mono)',
                    }}
                  >
                    {p.v}
                  </span>
                </div>
                <div
                  style={{
                    height: 4,
                    background: 'var(--c-bg-2)',
                    borderRadius: 4,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${p.pct}%`,
                      background: p.c,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <CSecH title="Santé système" />
        <div style={{ padding: '0 16px 24px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {SYSTEM.map((s, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  padding: '11px 0',
                  borderBottom: i < SYSTEM.length - 1 ? '1px solid var(--c-border)' : 'none',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: s.c,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 12, flex: 1 }}>{s.l}</span>
                <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{s.v}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
