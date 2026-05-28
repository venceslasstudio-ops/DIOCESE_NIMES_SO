/* eslint-disable jsx-a11y/aria-role */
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

export const metadata = { title: 'Groupes & mouvements' }

interface Group {
  t: string
  cat: string
  p: ParishSlug | 'all'
  resp: string
  members: number
  when: string
  on?: boolean
  restricted?: boolean
}

const GROUPS: Group[] = [
  {
    t: 'Chorale paroissiale',
    cat: 'Liturgie',
    p: 'bethleem',
    resp: 'Annie Vialle',
    members: 28,
    when: 'Vendredis 20:30',
  },
  {
    t: 'Catéchèse primaire CM1-CM2',
    cat: 'Caté',
    p: 'nde-short',
    resp: 'Anne Cardes',
    members: 42,
    when: 'Mercredis 14:00',
    on: true,
  },
  {
    t: 'Groupe de prière des Mères',
    cat: 'Prière',
    p: 'stcesaire',
    resp: 'Marie Lecourt',
    members: 14,
    when: 'Jeudis 20:30',
  },
  {
    t: "Scouts d'Europe — meute",
    cat: 'Jeunes',
    p: 'stpierre',
    resp: 'F. Daléas',
    members: 18,
    when: 'Samedis 14:00',
  },
  {
    t: 'Secours catholique local',
    cat: 'Solidarité',
    p: 'caissargues',
    resp: 'P. Boyer',
    members: 12,
    when: 'Mardis 9:00',
  },
  {
    t: 'MCR — Mouvement Chrétien des Retraités',
    cat: 'Communauté',
    p: 'bethleem',
    resp: 'H. Vialle',
    members: 22,
    when: 'Mensuel',
  },
  {
    t: 'Préparation au mariage',
    cat: 'Sacrements',
    p: 'all',
    resp: 'P. Olivier',
    members: 16,
    when: 'Sessions ponctuelles',
  },
  {
    t: "Équipe d'animation paroissiale",
    cat: 'EAP',
    p: 'bethleem',
    resp: 'M.-H. Blanc',
    members: 5,
    when: 'Bimensuel',
    restricted: true,
  },
]

export default function GroupesPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Groupes & mouvements"
        subtitle="8 actifs · 124 inscrits au total"
        action={
          <button
            type="button"
            aria-label="Nouveau groupe"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-primary)',
              color: '#F4EFE7',
              border: 'none',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <I.plus size={16} />
          </button>
        }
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
          <span className="chip dark">Tous · 8</span>
          <span className="chip outline">Catéchèse · 3</span>
          <span className="chip outline">Prière · 2</span>
          <span className="chip outline">Solidarité · 2</span>
          <span className="chip outline">Jeunes · 1</span>
        </div>

        <div style={{ padding: '0 14px 8px' }}>
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              height: 40,
              padding: '0 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
            }}
          >
            <I.search size={14} color="var(--c-text-muted)" />
            <input
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                fontFamily: 'inherit',
                fontSize: 12.5,
              }}
              placeholder="Rechercher un groupe…"
              aria-label="Rechercher un groupe"
            />
          </div>
        </div>

        <div
          style={{
            padding: '8px 14px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {GROUPS.map((g, i) => (
            <article
              key={i}
              className="surface"
              style={{
                padding: 12,
                borderLeft: g.on ? '3px solid var(--c-primary)' : '1px solid var(--c-border)',
              }}
            >
              <div style={{ display: 'flex', gap: 11 }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    flexShrink: 0,
                    overflow: 'hidden',
                    background: 'var(--c-bg-2)',
                    backgroundImage:
                      'repeating-linear-gradient(135deg, var(--c-bg-2), var(--c-bg-2) 6px, var(--c-surface-3) 6px, var(--c-surface-3) 12px)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <I.people size={20} color="var(--c-text-muted)" />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 6,
                      alignItems: 'flex-start',
                    }}
                  >
                    <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{g.t}</span>
                    {g.restricted ? <I.lock size={12} color="var(--c-text-muted)" /> : null}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: 5,
                      marginTop: 5,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="chip outline" style={{ fontSize: 9.5 }}>
                      {g.cat}
                    </span>
                    {g.p === 'all' ? (
                      <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>
                        5 paroisses
                      </span>
                    ) : (
                      <ParishChip slug={g.p} small />
                    )}
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      marginTop: 6,
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                      <I.user size={11} />
                      {g.resp}
                    </span>
                    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                      <I.people size={11} />
                      {g.members}
                    </span>
                    <span style={{ display: 'inline-flex', gap: 3, alignItems: 'center' }}>
                      <I.clock size={11} />
                      {g.when}
                    </span>
                  </div>
                </div>
                <I.chevronRight size={14} color="var(--c-text-mute2)" />
              </div>
            </article>
          ))}
        </div>
      </div>

      <CFab label="Nouveau groupe" />
      <CNavbar active="contenu" role="pretre" badge={{}} />
    </CFrame>
  )
}
