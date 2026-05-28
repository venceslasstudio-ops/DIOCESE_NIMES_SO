import Link from 'next/link'
import { Clock, MoreVertical, User, Users } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getMissions } from '@/lib/data/get-missions'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function MissionsListPage() {
  const user = await getCurrentUser()
  const isContribOnly = user?.role === 'contributeur' || user?.role === 'moderateur'
  const items = await getMissions({
    paroisseIds: isContribOnly ? user?.paroisseIds : undefined,
    limit: 50,
  })
  const ouvertes = items.filter((m) => m.statut === 'ouverte').length
  const urgentes = items.filter((m) => m.urgence === 'urgente').length
  const pourvues = items.filter((m) => m.statut === 'pourvue').length

  return (
    <>
      <CTopBar
        back
        title="Missions bénévoles"
        subtitle={`${String(ouvertes)} ouverte${ouvertes === 1 ? '' : 's'} · ${String(urgentes)} urgente${urgentes === 1 ? '' : 's'}`}
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Ouvertes · {ouvertes}</span>
          {urgentes > 0 && (
            <span
              className="chip outline"
              style={{
                background: 'var(--c-warning-bg)',
                color: 'var(--c-warning)',
                borderColor: 'transparent',
              }}
            >
              Urgentes · {urgentes}
            </span>
          )}
          {pourvues > 0 && <span className="chip outline">Pourvues · {pourvues}</span>}
          <span className="chip outline">Toutes · {items.length}</span>
        </div>

        {items.length === 0 ? (
          <div
            className="surface"
            style={{
              margin: '0 14px',
              padding: 30,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--c-text-muted)',
            }}
          >
            Aucune mission ouverte pour l&apos;instant.
          </div>
        ) : (
          <div
            style={{
              padding: '0 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {items.map((m) => (
              <div
                key={m.id}
                className="surface"
                style={{
                  padding: 12,
                  borderLeft: m.isUrgent
                    ? '3px solid var(--c-warning)'
                    : m.isFull
                      ? '3px solid var(--c-sage)'
                      : '1px solid var(--c-border)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    marginBottom: 6,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      gap: 5,
                      flexWrap: 'wrap',
                      alignItems: 'center',
                    }}
                  >
                    {m.paroisseSlug && <ParishChip slug={m.paroisseSlug} small short />}
                    {m.categorie && (
                      <span className="chip outline" style={{ fontSize: 9.5 }}>
                        {m.categorie}
                      </span>
                    )}
                    {m.isUrgent && (
                      <span
                        className="chip"
                        style={{
                          background: 'var(--c-warning-bg)',
                          color: 'var(--c-warning)',
                          fontSize: 9.5,
                        }}
                      >
                        Urgent
                      </span>
                    )}
                    {m.isFull && (
                      <span
                        className="chip"
                        style={{
                          background: 'var(--c-sage-soft)',
                          color: 'var(--c-primary)',
                          fontSize: 9.5,
                        }}
                      >
                        Pourvue ✓
                      </span>
                    )}
                  </div>
                  <button
                    aria-label="Plus"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--c-text-muted)',
                      padding: 0,
                    }}
                  >
                    <MoreVertical size={15} />
                  </button>
                </div>

                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    lineHeight: 1.25,
                    marginBottom: 6,
                  }}
                >
                  {m.titre}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    marginBottom: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  {m.dateDebut && (
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <Clock size={11} />
                      {formatDateFr(m.dateDebut, "EEE d MMM '·' HH:mm")}
                    </span>
                  )}
                  {m.contactNom && (
                    <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                      <User size={11} />
                      Réf. {m.contactNom}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 8,
                  }}
                >
                  <div
                    style={{
                      flex: 1,
                      height: 6,
                      background: 'var(--c-bg-2)',
                      borderRadius: 4,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${String(Math.min(100, (m.nbVolontairesActuel / Math.max(m.nbVolontairesMin, 1)) * 100))}%`,
                        background: m.isFull
                          ? 'var(--c-sage)'
                          : m.isUrgent
                            ? 'var(--c-warning)'
                            : 'var(--c-primary)',
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      fontFamily: 'var(--ff-mono)',
                      color: m.isFull ? 'var(--c-sage)' : 'var(--c-text)',
                    }}
                  >
                    {m.nbVolontairesActuel}/{m.nbVolontairesMin}
                  </span>
                </div>

                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <Link
                    href={`/missions/${String(m.id)}/volontaires`}
                    className="btn btn-secondary"
                    style={{
                      height: 32,
                      fontSize: 10.5,
                      padding: '0 12px',
                      flex: 1,
                      textDecoration: 'none',
                    }}
                  >
                    <Users size={12} /> Volontaires ({m.nbVolontairesActuel})
                  </Link>
                  <button
                    className="btn btn-primary"
                    style={{
                      height: 32,
                      fontSize: 10.5,
                      padding: '0 12px',
                      flex: 1,
                    }}
                  >
                    Relancer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 20 }} />
      </main>

      <CFab label="Nouvelle mission" />
    </>
  )
}
