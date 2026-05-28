import Link from 'next/link'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, List, MapPin } from 'lucide-react'
import { ParishChip } from '@/components/ui/parish-chip'
import { CSecH } from '@/components/shell/c-section'
import { CFab } from '@/components/shell/c-fab'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getEvenements } from '@/lib/data/get-evenements'
import { formatDateFr } from '@/lib/utils/format-date'
import { PARISHES, type ParishSlug } from '@/lib/constants/parishes'

export const dynamic = 'force-dynamic'

export default async function EventsCalendarPage() {
  const user = await getCurrentUser()
  const isContribOnly = user?.role === 'contributeur'

  // Mois courant
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
  const todayDay = now.getDate()

  const events = await getEvenements({
    fromIso: monthStart.toISOString(),
    toIso: monthEnd.toISOString(),
    paroisseIds: isContribOnly ? user?.paroisseIds : undefined,
    limit: 200,
  })

  // Map day → colors
  const colorsByDay = new Map<number, string[]>()
  for (const e of events) {
    const d = new Date(e.dateDebut)
    if (d.getMonth() !== now.getMonth()) continue
    const day = d.getDate()
    const c = e.paroisses[0]?.couleur ?? 'var(--c-primary)'
    const list = colorsByDay.get(day) ?? []
    if (!list.includes(c)) list.push(c)
    colorsByDay.set(day, list)
  }

  // Sélection : aujourd'hui
  const selectedDayEvents = events.filter((e) => {
    const d = new Date(e.dateDebut)
    return d.getDate() === todayDay && d.getMonth() === now.getMonth()
  })

  const monthLabelRaw = formatDateFr(now, 'MMMM yyyy')
  const [monthLabel, yearLabel] = monthLabelRaw.split(' ')
  const firstDayOfWeek = (monthStart.getDay() + 6) % 7 // L=0
  const daysInMonth = monthEnd.getDate()
  const cells = Array.from({ length: 42 }, (_, i) => i - firstDayOfWeek + 1)

  return (
    <>
      <CTopBar
        back
        title="Événements"
        subtitle={`${monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)} ${yearLabel}`}
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              aria-label="Vue calendrier"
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
              <CalendarIcon size={14} />
            </button>
            <Link
              href="/contenu/evenements/liste"
              aria-label="Vue liste"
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
              <List size={14} />
            </Link>
          </div>
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 16px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            aria-label="Mois précédent"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <ChevronLeft size={15} />
          </button>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontFamily: 'var(--ff-display)', fontSize: 22, fontWeight: 500 }}>
              {monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}
            </span>
            <span
              style={{
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 18,
                color: 'var(--c-text-muted)',
              }}
            >
              {yearLabel}
            </span>
          </div>
          <button
            aria-label="Mois suivant"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <div
          style={{
            padding: '0 14px 12px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Toutes paroisses</span>
          {(Object.keys(PARISHES) as ParishSlug[]).map((slug) => (
            <ParishChip key={slug} slug={slug} small short />
          ))}
        </div>

        <div style={{ padding: '0 14px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 4,
              marginBottom: 6,
            }}
          >
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
              <div
                key={i}
                style={{
                  textAlign: 'center',
                  fontSize: 10,
                  fontWeight: 600,
                  color: 'var(--c-text-muted)',
                  letterSpacing: 0.06,
                }}
              >
                {d}
              </div>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
            {cells.map((day, i) => {
              const isCur = day >= 1 && day <= daysInMonth
              const today = day === todayDay
              const ev = isCur ? (colorsByDay.get(day) ?? []) : []
              return (
                <div
                  key={i}
                  style={{
                    aspectRatio: '1',
                    background: today
                      ? 'var(--c-primary)'
                      : isCur
                        ? 'var(--c-surface)'
                        : 'transparent',
                    color: today ? '#F4EFE7' : isCur ? 'var(--c-text)' : 'var(--c-text-mute2)',
                    borderRadius: 8,
                    border: isCur && !today ? '1px solid var(--c-border)' : 'none',
                    padding: 4,
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: today ? 600 : 500 }}>
                    {isCur ? day : ''}
                  </div>
                  {ev.length > 0 && (
                    <div
                      style={{
                        display: 'flex',
                        gap: 1.5,
                        marginTop: 'auto',
                        flexWrap: 'wrap',
                      }}
                    >
                      {ev.slice(0, 3).map((c, j) => (
                        <span
                          key={j}
                          style={{
                            width: 4,
                            height: 4,
                            borderRadius: 999,
                            background: today ? '#F4EFE7' : c,
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <CSecH
          title={`Aujourd'hui · ${formatDateFr(now, 'EEEE d MMMM').replace(/^./, (c) => c.toUpperCase())}`}
          action={`${String(selectedDayEvents.length)} événement${selectedDayEvents.length === 1 ? '' : 's'}`}
        />
        <div
          style={{
            padding: '0 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {selectedDayEvents.length === 0 ? (
            <div
              className="surface"
              style={{
                padding: 20,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--c-text-muted)',
              }}
            >
              Aucun événement aujourd&apos;hui.
            </div>
          ) : (
            selectedDayEvents.map((e) => {
              const d = new Date(e.dateDebut)
              const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
              const c = e.paroisses[0]?.couleur ?? 'var(--c-primary)'
              return (
                <div
                  key={e.id}
                  className="surface"
                  style={{ padding: 12, display: 'flex', gap: 12 }}
                >
                  <div
                    style={{
                      width: 4,
                      borderRadius: 4,
                      background: c,
                      alignSelf: 'stretch',
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: c,
                          fontFamily: 'var(--ff-mono)',
                        }}
                      >
                        {time}
                      </span>
                      {e.paroisses[0] && <ParishChip slug={e.paroisses[0].slug} small short />}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        marginBottom: 3,
                        lineHeight: 1.2,
                      }}
                    >
                      {e.titre}
                    </div>
                    {e.lieu && (
                      <div
                        style={{
                          fontSize: 10.5,
                          color: 'var(--c-text-muted)',
                          display: 'inline-flex',
                          gap: 3,
                          alignItems: 'center',
                        }}
                      >
                        <MapPin size={11} />
                        {e.lieu}
                      </div>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </div>

        <div style={{ height: 24 }} />
      </main>

      <CFab label="Événement" href="/contenu/evenements/nouveau" />
    </>
  )
}
