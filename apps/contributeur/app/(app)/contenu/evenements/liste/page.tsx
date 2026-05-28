import Link from 'next/link'
import { Calendar as CalendarIcon, List, MapPin } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getEvenements, type EvenementListItem } from '@/lib/data/get-evenements'
import { formatDateFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

function startOfToday(): string {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

function endOfRange(days = 90): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

function groupByDay(
  items: EvenementListItem[],
): { date: string; label: string; events: EvenementListItem[] }[] {
  const groups = new Map<string, EvenementListItem[]>()
  for (const e of items) {
    const d = new Date(e.dateDebut)
    const key = d.toISOString().slice(0, 10)
    const list = groups.get(key) ?? []
    list.push(e)
    groups.set(key, list)
  }
  const today = new Date().toISOString().slice(0, 10)
  return Array.from(groups.entries()).map(([date, events]) => {
    const d = new Date(`${date}T12:00:00`)
    const labelRaw = formatDateFr(d, 'EEEE d MMMM')
    const label = labelRaw.charAt(0).toUpperCase() + labelRaw.slice(1)
    return {
      date,
      label: date === today ? `Aujourd'hui · ${label.toLowerCase()}` : label,
      events,
    }
  })
}

export default async function EventsListPage() {
  const user = await getCurrentUser()
  const isContribOnly = user?.role === 'contributeur'
  const items = await getEvenements({
    fromIso: startOfToday(),
    toIso: endOfRange(90),
    paroisseIds: isContribOnly ? user?.paroisseIds : undefined,
    limit: 100,
  })
  const days = groupByDay(items)
  return (
    <>
      <CTopBar
        back
        title="Événements"
        subtitle={`${String(items.length)} prévu${items.length === 1 ? '' : 's'} à venir`}
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            <Link
              href="/contenu/evenements"
              aria-label="Vue calendrier"
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'transparent',
                border: '1px solid var(--c-border)',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--c-text-muted)',
              }}
            >
              <CalendarIcon size={14} />
            </Link>
            <button
              aria-label="Vue liste"
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'var(--c-sage-soft)',
                border: 'none',
                display: 'grid',
                placeItems: 'center',
                color: 'var(--c-primary)',
              }}
            >
              <List size={14} />
            </button>
          </div>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '0 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">À venir · {items.length}</span>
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
            Aucun événement programmé.
            <br />
            <Link
              href="/contenu/evenements/nouveau"
              style={{
                color: 'var(--c-primary)',
                fontWeight: 600,
                marginTop: 8,
                display: 'inline-block',
              }}
            >
              Créer le premier →
            </Link>
          </div>
        ) : (
          days.map((day) => (
            <div key={day.date}>
              <div
                style={{
                  padding: '16px 16px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span className="micro" style={{ color: 'var(--c-text-muted)' }}>
                  {day.label}
                </span>
                <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
              </div>
              <div
                style={{
                  padding: '0 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {day.events.map((e) => {
                  const d = new Date(e.dateDebut)
                  const hh = String(d.getHours()).padStart(2, '0')
                  const mm = String(d.getMinutes()).padStart(2, '0')
                  const couleur = e.paroisses[0]?.couleur ?? 'var(--c-primary)'
                  return (
                    <div
                      key={e.id}
                      className="surface"
                      style={{
                        padding: 12,
                        display: 'flex',
                        gap: 12,
                        alignItems: 'stretch',
                        borderLeft: `3px solid ${couleur}`,
                      }}
                    >
                      <div
                        style={{
                          width: 48,
                          flexShrink: 0,
                          borderRadius: 10,
                          background: 'var(--c-bg-2)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '6px 0',
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            fontFamily: 'var(--ff-mono)',
                            color: 'var(--c-text-muted)',
                          }}
                        >
                          {hh}h
                        </span>
                        <span
                          style={{
                            fontSize: 14,
                            fontFamily: 'var(--ff-display)',
                            fontWeight: 500,
                            color: 'var(--c-primary)',
                          }}
                        >
                          {mm}
                        </span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            gap: 6,
                            marginBottom: 4,
                            flexWrap: 'wrap',
                            alignItems: 'center',
                          }}
                        >
                          {e.paroisses.length > 0 ? (
                            e.paroisses.map((p) => (
                              <ParishChip key={p.slug} slug={p.slug} small short />
                            ))
                          ) : (
                            <span style={{ fontSize: 9, color: 'var(--c-text-muted)' }}>
                              5 paroisses
                            </span>
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            lineHeight: 1.2,
                            marginBottom: 4,
                          }}
                        >
                          {e.titre}
                        </div>
                        <div
                          style={{
                            fontSize: 10.5,
                            color: 'var(--c-text-muted)',
                            display: 'flex',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          {e.lieu && (
                            <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                              <MapPin size={11} />
                              {e.lieu}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}

        <div style={{ height: 24 }} />
      </main>

      <CFab label="Événement" href="/contenu/evenements/nouveau" />
    </>
  )
}
