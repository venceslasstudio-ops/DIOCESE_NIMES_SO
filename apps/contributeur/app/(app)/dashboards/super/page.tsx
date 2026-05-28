import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { KpiTile } from '@/components/ui/kpi-tile'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getSuperDashboard } from '@/lib/data/get-dashboard-super'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

function statusColor(s: 'ok' | 'warn' | 'down'): string {
  if (s === 'ok') return 'var(--c-sage)'
  if (s === 'warn') return 'var(--c-tertiary-2)'
  return 'var(--c-warning)'
}

export default async function DashboardSuperPage() {
  const user = await getCurrentUser()
  const data = await getSuperDashboard()
  const peakDay = data.engagement.sessions.indexOf(data.engagement.peak)
  return (
    <>
      <CTopBar
        badge={data.kpis.signalementsOuverts}
        user={user ? { name: user.name, color: 'var(--c-tertiary-2)' } : undefined}
      />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role="super" />
          </div>
          <Display size={26}>
            Pilotage <span className="display-italic">hebdo</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            Semaine du {formatDateFr(new Date(), 'd MMMM yyyy')} — vue d&apos;ensemble des 5
            paroisses.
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
            value={data.kpis.connectes.toLocaleString('fr-FR')}
            sub="comptes actifs"
            accent="var(--c-primary)"
          />
          <KpiTile
            label="Intentions reçues"
            value={String(data.kpis.intentions)}
            sub="total"
            accent="var(--c-or)"
          />
          <KpiTile
            label="Annonces publiées"
            value={String(data.kpis.annonces)}
            sub="toutes paroisses"
            accent="var(--c-primary)"
          />
          <KpiTile
            label="Signalements ouverts"
            value={String(data.kpis.signalementsOuverts)}
            sub="à traiter"
            accent="var(--c-warning)"
          />
        </div>

        <CSecH title="Engagement par jour" />
        <div style={{ padding: '0 16px' }}>
          <div className="surface" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 90 }}>
              {data.engagement.sessions.map((h, i) => (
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
                      height: `${String(Math.round((h / data.engagement.peak) * 100))}%`,
                      borderRadius: 4,
                      background: i === peakDay ? 'var(--c-primary)' : 'var(--c-sage)',
                      minHeight: 2,
                    }}
                  />
                  <span style={{ fontSize: 9, color: 'var(--c-text-muted)' }}>
                    {data.engagement.dayLabels[i]}
                  </span>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 10, fontSize: 11, color: 'var(--c-text-muted)' }}>
              Pic{' '}
              <strong style={{ color: 'var(--c-text)' }}>
                {data.engagement.peak} action{data.engagement.peak === 1 ? '' : 's'}
              </strong>{' '}
              cette semaine.
            </div>
          </div>
        </div>

        <CSecH title="Par paroisse" />
        <div style={{ padding: '0 16px 8px' }}>
          <div className="surface" style={{ padding: '4px 14px' }}>
            {data.byParoisse.map((p, i) => (
              <div
                key={p.slug}
                style={{
                  padding: '11px 0',
                  borderBottom:
                    i < data.byParoisse.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                        background: p.couleur,
                      }}
                    />
                    {p.nom}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      fontFamily: 'var(--ff-mono)',
                    }}
                  >
                    {p.sessions}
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
                      width: `${String(p.pct)}%`,
                      background: p.couleur,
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
            {data.systeme.map((s, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  padding: '11px 0',
                  borderBottom: i < data.systeme.length - 1 ? '1px solid var(--c-border)' : 'none',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: statusColor(s.status),
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontSize: 12, flex: 1 }}>{s.label}</span>
                <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
