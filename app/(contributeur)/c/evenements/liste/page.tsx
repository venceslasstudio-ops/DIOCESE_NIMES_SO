/* eslint-disable jsx-a11y/aria-role */
import Link from 'next/link'

import {
  CFab,
  CFrame,
  CNavbar,
  CTopBar,
  ParishChip,
  StatusBar,
  type ParishSlug,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Événements — agenda' }

interface EventItem {
  t: string
  p: ParishSlug
  c: string
  time: string
  place: string
  rec?: string
  reg?: string
  waiting?: number
  flag?: boolean
}

const DAYS: { date: string; events: EventItem[] }[] = [
  {
    date: "Aujourd'hui · jeu. 15 mai",
    events: [
      {
        t: 'Messe quotidienne',
        p: 'stpierre',
        c: 'var(--p-stpierre)',
        time: '07:00',
        place: 'Saint-Pierre',
        rec: 'Quotidienne',
      },
      {
        t: 'Préparation au mariage — session 3',
        p: 'caissargues',
        c: 'var(--p-caissargues)',
        time: '19:30',
        place: 'Salle paroissiale',
        reg: '12/12',
        waiting: 2,
      },
      {
        t: 'Veillée de prière des Mères',
        p: 'bethleem',
        c: 'var(--p-bethleem)',
        time: '20:30',
        place: 'Bethléem',
      },
    ],
  },
  {
    date: 'Vendredi 16 mai',
    events: [
      {
        t: 'Adoration eucharistique',
        p: 'nde-short',
        c: 'var(--p-nde)',
        time: '20:00',
        place: 'NDE',
        rec: 'Hebdomadaire',
      },
    ],
  },
  {
    date: 'Samedi 17 mai',
    events: [
      {
        t: 'Mariage de Sophie & Thomas',
        p: 'nde-short',
        c: 'var(--p-nde)',
        time: '15:30',
        place: 'NDE',
        flag: true,
      },
      {
        t: 'Confirmation des jeunes',
        p: 'stpierre',
        c: 'var(--p-stpierre)',
        time: '18:00',
        place: 'Saint-Pierre',
        reg: '32/32',
        flag: true,
      },
    ],
  },
  {
    date: 'Dimanche 18 mai · Pentecôte',
    events: [
      {
        t: 'Veillée de Pentecôte œcuménique',
        p: 'bethleem',
        c: 'var(--p-bethleem)',
        time: '20:30',
        place: 'Bethléem',
        flag: true,
      },
    ],
  },
]

export default function EventsListPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Événements"
        subtitle="58 prévus · 12 inscriptions ouvertes"
        action={
          <div style={{ display: 'flex', gap: 4 }}>
            <Link
              href="/c/evenements"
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
                textDecoration: 'none',
              }}
            >
              <I.calendar size={14} />
            </Link>
            <button
              type="button"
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
              <I.list size={14} />
            </button>
          </div>
        }
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '0 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">À venir · 58</span>
          <span className="chip outline">Aujourd&apos;hui · 3</span>
          <span className="chip outline">Cette semaine · 14</span>
          <span className="chip outline">Avec inscription · 12</span>
        </div>

        {DAYS.map((day, i) => (
          <div key={i}>
            <div
              style={{
                padding: '16px 16px 8px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <span className="micro" style={{ color: 'var(--c-text-muted)' }}>
                {day.date}
              </span>
              <div style={{ flex: 1, height: 1, background: 'var(--c-border)' }} />
            </div>
            <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {day.events.map((e, j) => (
                <article
                  key={j}
                  className="surface"
                  style={{
                    padding: 12,
                    display: 'flex',
                    gap: 12,
                    alignItems: 'stretch',
                    borderLeft: e.flag ? `3px solid ${e.c}` : '1px solid var(--c-border)',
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
                      {e.time.split(':')[0]}h
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        fontFamily: 'var(--ff-display)',
                        fontWeight: 500,
                        color: 'var(--c-primary)',
                      }}
                    >
                      {e.time.split(':')[1]}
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
                      <ParishChip slug={e.p} small />
                      {e.rec ? (
                        <span
                          style={{
                            fontSize: 9,
                            color: 'var(--c-text-muted)',
                            display: 'inline-flex',
                            gap: 3,
                            alignItems: 'center',
                          }}
                        >
                          <I.refresh size={10} /> {e.rec}
                        </span>
                      ) : null}
                    </div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        lineHeight: 1.2,
                        marginBottom: 4,
                      }}
                    >
                      {e.t}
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
                      <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                        <I.mapPin size={11} />
                        {e.place}
                      </span>
                      {e.reg ? (
                        <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                          <I.people size={11} />
                          {e.reg} inscrits {e.waiting ? `· ${e.waiting} en attente` : ''}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ))}

        <div style={{ height: 24 }} />
      </div>

      <CFab label="Événement" href="/c/evenements/nouveau" />
      <CNavbar active="contenu" role="pretre" badge={{ contenu: 3 }} />
    </CFrame>
  )
}
