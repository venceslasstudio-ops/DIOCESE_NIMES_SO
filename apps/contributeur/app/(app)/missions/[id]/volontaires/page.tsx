import { notFound } from 'next/navigation'
import { Check, Clock, Mail } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { ParishChip } from '@/components/ui/parish-chip'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getMissions, getMissionVolontaires } from '@/lib/data/get-missions'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

export default async function VolunteersPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const numericId = parseInt(id, 10)
  if (Number.isNaN(numericId)) notFound()
  const [allMissions, volontaires] = await Promise.all([
    getMissions({ limit: 100 }),
    getMissionVolontaires(numericId),
  ])
  const mission = allMissions.find((m) => m.id === numericId)
  if (!mission) notFound()
  const pct = Math.min(
    100,
    (mission.nbVolontairesActuel / Math.max(mission.nbVolontairesMin, 1)) * 100,
  )

  return (
    <>
      <CTopBar back title="Volontaires" subtitle={`« ${mission.titre} »`} />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 14px' }}>
          <div className="surface-cream" style={{ padding: 14 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Mission</span>
              {mission.paroisseSlug && <ParishChip slug={mission.paroisseSlug} small short />}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{mission.titre}</div>
            {mission.dateDebut && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--c-text-muted)',
                  marginTop: 4,
                  display: 'inline-flex',
                  gap: 4,
                  alignItems: 'center',
                }}
              >
                <Clock size={10} /> {formatDateFr(mission.dateDebut, "EEE d MMM '·' HH:mm")}
              </div>
            )}
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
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
                    width: `${String(pct)}%`,
                    background: mission.isFull
                      ? 'var(--c-sage)'
                      : mission.isUrgent
                        ? 'var(--c-warning)'
                        : 'var(--c-primary)',
                  }}
                />
              </div>
              <span style={{ fontSize: 11, fontWeight: 600, fontFamily: 'var(--ff-mono)' }}>
                {mission.nbVolontairesActuel}/{mission.nbVolontairesMin}
              </span>
            </div>
          </div>
        </div>

        {volontaires.length === 0 ? (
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
            Aucun volontaire inscrit pour le moment.
          </div>
        ) : (
          <div
            style={{
              padding: '0 14px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {volontaires.map((v) => (
              <div key={v.utilisateurId} className="surface" style={{ padding: 12 }}>
                <div style={{ display: 'flex', gap: 11, alignItems: 'center' }}>
                  <Avatar name={v.nom} size={40} src={v.photoUrl ?? undefined} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{v.nom}</div>
                    {v.email && (
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--c-text-muted)',
                          display: 'inline-flex',
                          gap: 4,
                          alignItems: 'center',
                          marginTop: 3,
                        }}
                      >
                        <Mail size={10} />
                        {v.email}
                      </div>
                    )}
                  </div>
                  <Check size={16} color="var(--c-sage)" />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
