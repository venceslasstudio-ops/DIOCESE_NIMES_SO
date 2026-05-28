/* eslint-disable jsx-a11y/aria-role */
import Link from 'next/link'

import {
  CFab,
  CFrame,
  CNavbar,
  CSecH,
  CTopBar,
  ParishChip,
  StatusBar,
  type ParishSlug,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Événements — calendrier' }

const EVENTS_BY_DAY: Record<number, string[]> = {
  3: ['var(--p-bethleem)', 'var(--p-nde)'],
  7: ['var(--p-stpierre)'],
  10: ['var(--p-bethleem)', 'var(--p-stcesaire)', 'var(--p-caissargues)'],
  11: ['var(--p-bethleem)'],
  14: ['var(--p-nde)'],
  15: ['var(--p-stpierre)', 'var(--p-caissargues)'],
  17: ['var(--p-bethleem)'],
  18: ['var(--p-bethleem)', 'var(--c-or)', 'var(--p-nde)'],
  19: ['var(--c-or)'],
  21: ['var(--p-caissargues)'],
  24: ['var(--p-stpierre)'],
  25: ['var(--p-nde)'],
  26: ['var(--p-stcesaire)'],
  31: ['var(--p-bethleem)', 'var(--p-nde)', 'var(--p-stcesaire)'],
}

interface DayEvent {
  t: string
  p: ParishSlug
  c: string
  time: string
  place: string
  reg?: number
}
const TODAY_EVENTS: DayEvent[] = [
  {
    t: 'Messe quotidienne',
    p: 'stpierre',
    c: 'var(--p-stpierre)',
    time: '07:00',
    place: 'Saint-Pierre',
  },
  {
    t: 'Préparation au mariage — session 3',
    p: 'caissargues',
    c: 'var(--p-caissargues)',
    time: '19:30',
    place: 'Salle paroissiale',
    reg: 12,
  },
  {
    t: 'Veillée de prière des Mères de famille',
    p: 'bethleem',
    c: 'var(--p-bethleem)',
    time: '20:30',
    place: 'Bethléem',
  },
]

const PARISH_BAR: { slug: string; nom: string; couleur: string }[] = [
  { slug: 'toutes', nom: 'Toutes', couleur: 'var(--c-secondary)' },
  { slug: 'bethleem', nom: 'Bethléem', couleur: 'var(--p-bethleem)' },
  { slug: 'nde', nom: 'NDE', couleur: 'var(--p-nde)' },
  { slug: 'caissargues', nom: 'Caissargues', couleur: 'var(--p-caissargues)' },
  { slug: 'stpierre', nom: 'St-Pierre', couleur: 'var(--p-stpierre)' },
  { slug: 'stcesaire', nom: 'St-Césaire', couleur: 'var(--p-stcesaire)' },
]

export default function EventsCalendarPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Événements"
        subtitle="Mai 2026"
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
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
              <I.calendar size={14} />
            </button>
            <Link
              href="/c/evenements/liste"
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
                textDecoration: 'none',
              }}
            >
              <I.list size={14} />
            </Link>
          </div>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        {/* Month nav */}
        <div
          style={{
            padding: '4px 16px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <button
            type="button"
            aria-label="Mois précédent"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.chevronLeft size={15} />
          </button>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontFamily: 'var(--ff-display)', fontSize: 22, fontWeight: 500 }}>
              Mai
            </span>
            <span
              style={{
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                fontSize: 18,
                color: 'var(--c-text-muted)',
              }}
            >
              2026
            </span>
          </div>
          <button
            type="button"
            aria-label="Mois suivant"
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.chevronRight size={15} />
          </button>
        </div>

        {/* Parish filter pills */}
        <div
          style={{
            display: 'flex',
            gap: 6,
            padding: '4px 16px 12px',
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {PARISH_BAR.map((p) => {
            const active = p.slug === 'toutes'
            return (
              <button
                key={p.slug}
                type="button"
                style={{
                  flexShrink: 0,
                  height: 28,
                  padding: '0 12px',
                  border: '1px solid var(--c-border)',
                  borderRadius: 9999,
                  background: active ? 'var(--c-primary)' : 'transparent',
                  color: active ? '#F4EFE7' : 'var(--c-text-muted)',
                  borderColor: active ? 'var(--c-primary)' : 'var(--c-border)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 11.5,
                  fontWeight: 500,
                  whiteSpace: 'nowrap',
                  fontFamily: 'inherit',
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: '50%',
                    background: p.couleur,
                  }}
                />
                {p.nom}
              </button>
            )
          })}
        </div>

        {/* Calendar grid */}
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
            {Array.from({ length: 35 }).map((_, i) => {
              const day = i - 3
              const isCur = day >= 1 && day <= 31
              const today = day === 15
              const ev = EVENTS_BY_DAY[day] ?? []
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
                  {ev.length > 0 ? (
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
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>

        <CSecH title="Jeudi 15 mai" action="3 événements" />
        <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {TODAY_EVENTS.map((e, i) => (
            <article key={i} className="surface" style={{ padding: 12, display: 'flex', gap: 12 }}>
              <div style={{ width: 4, borderRadius: 4, background: e.c, alignSelf: 'stretch' }} />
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
                      color: e.c,
                      fontFamily: 'var(--ff-mono)',
                    }}
                  >
                    {e.time}
                  </span>
                  <ParishChip slug={e.p} small />
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 3, lineHeight: 1.2 }}>
                  {e.t}
                </div>
                <div
                  style={{
                    fontSize: 10.5,
                    color: 'var(--c-text-muted)',
                    display: 'flex',
                    gap: 8,
                  }}
                >
                  <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                    <I.mapPin size={11} />
                    {e.place}
                  </span>
                  {e.reg ? (
                    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                      <I.people size={11} />
                      {e.reg} inscrits
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div style={{ height: 24 }} />
      </div>

      <CFab label="Événement" href="/c/evenements/nouveau" />
      <CNavbar active="contenu" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
