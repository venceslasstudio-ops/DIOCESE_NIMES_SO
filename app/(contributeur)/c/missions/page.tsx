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

export const metadata = { title: 'Missions bénévoles' }

interface Mission {
  t: string
  p: ParishSlug
  urg?: boolean
  cat: string
  need: number
  have: number
  ref: string
  when: string
  waiting?: number
  full?: boolean
}

const MISSIONS: Mission[] = [
  {
    t: "Servants d'autel pour Pentecôte",
    p: 'bethleem',
    urg: true,
    cat: 'Liturgie',
    need: 8,
    have: 3,
    ref: 'P. Olivier',
    when: 'Dim. 18 mai · 11:00',
  },
  {
    t: 'Visite aux personnes âgées EHPAD Bel-Air',
    p: 'stpierre',
    cat: 'Eucharistie malades',
    need: 6,
    have: 5,
    ref: 'C. Boyer',
    when: 'Hebdomadaire · vendredis',
  },
  {
    t: 'Préparation salle Kermesse 2026',
    p: 'nde-short',
    urg: true,
    cat: 'Logistique',
    need: 12,
    have: 4,
    ref: 'Sec. NDE',
    when: 'Ven. 7 juin · 14:00',
    waiting: 2,
  },
  {
    t: 'Accueil dimanche',
    p: 'stcesaire',
    cat: 'Accueil',
    need: 4,
    have: 2,
    ref: 'EAP',
    when: 'Hebdomadaire',
  },
  {
    t: 'Animation goûter caté',
    p: 'caissargues',
    cat: 'Caté',
    need: 3,
    have: 3,
    ref: 'A. Cardes',
    when: 'Mer. 21 mai',
    full: true,
  },
]

export default function MissionsPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Missions bénévoles"
        subtitle="18 ouvertes · 4 urgentes"
      />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Ouvertes · 18</span>
          <span
            className="chip outline"
            style={{
              background: 'var(--c-warning-bg)',
              color: 'var(--c-warning)',
              borderColor: 'transparent',
            }}
          >
            Urgentes · 4
          </span>
          <span className="chip outline">Pourvues · 12</span>
          <span className="chip outline">Toutes</span>
        </div>

        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {MISSIONS.map((m, i) => (
            <article
              key={i}
              className="surface"
              style={{
                padding: 12,
                borderLeft: m.urg
                  ? '3px solid var(--c-warning)'
                  : m.full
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
                  <ParishChip slug={m.p} small />
                  <span className="chip outline" style={{ fontSize: 9.5 }}>
                    {m.cat}
                  </span>
                  {m.urg ? (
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
                  ) : null}
                  {m.full ? (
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
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label="Actions"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--c-text-muted)',
                    padding: 0,
                  }}
                >
                  <I.kebab size={15} />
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
                {m.t}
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
                <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                  <I.clock size={11} />
                  {m.when}
                </span>
                <span style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                  <I.user size={11} />
                  Réf. {m.ref}
                </span>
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
                      width: `${(m.have / m.need) * 100}%`,
                      background: m.full
                        ? 'var(--c-sage)'
                        : m.urg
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
                    color: m.full ? 'var(--c-sage)' : 'var(--c-text)',
                  }}
                >
                  {m.have}/{m.need}
                </span>
              </div>
              {m.waiting ? (
                <div style={{ fontSize: 10, color: 'var(--c-tertiary-2)', marginBottom: 2 }}>
                  + {m.waiting} en attente de confirmation
                </div>
              ) : null}

              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <Link
                  href={`/c/missions/${i + 1}/volontaires`}
                  className="btn btn-secondary"
                  style={{ height: 32, fontSize: 10.5, padding: '0 12px', flex: 1 }}
                >
                  <I.people size={12} /> Volontaires ({m.have})
                </Link>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ height: 32, fontSize: 10.5, padding: '0 12px', flex: 1 }}
                >
                  Relancer
                </button>
              </div>
            </article>
          ))}
        </div>

        <div style={{ height: 20 }} />
      </div>

      <CFab label="Nouvelle mission" />
      <CNavbar active="contenu" role="pretre" badge={{}} />
    </CFrame>
  )
}
