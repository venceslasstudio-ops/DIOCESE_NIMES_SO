/* eslint-disable jsx-a11y/aria-role -- "role" prop here is a domain role, not an ARIA role */
import {
  CFrame,
  CNavbar,
  CTopBar,
  Display,
  RoleBadge,
  StatusBar,
} from '@/components/contributeur/primitives'
import { TodoCard } from '@/components/contributeur/dashboard-bits'
import { I, type IconName } from '@/components/contributeur/icons'

interface ModItem {
  p: 'high' | 'med'
  pcolor: string
  icon: IconName
  t: string
  sub: string
  tag: string
  time: string
  unread?: boolean
}

const items: ModItem[] = [
  {
    p: 'high',
    pcolor: 'var(--c-warning)',
    icon: 'flag',
    t: "« Tout ça c'est du sale… »",
    sub: 'Comm. signalé · Annonce Kermesse · par M. Vidal',
    tag: 'vulgaire',
    time: 'il y a 18 min',
    unread: true,
  },
  {
    p: 'high',
    pcolor: 'var(--c-warning)',
    icon: 'flag',
    t: "« C'est une honte de demander de l'argent à… »",
    sub: 'Comm. signalé · Campagne Carême · 2 signalements',
    tag: 'diffamation',
    time: 'il y a 42 min',
    unread: true,
  },
  {
    p: 'med',
    pcolor: 'var(--c-tertiary-2)',
    icon: 'verified',
    t: 'Demande vérification — Catherine D.',
    sub: 'Paroissienne NDE · pièce ID jointe',
    tag: 'vérif.',
    time: 'il y a 1 h',
    unread: true,
  },
  {
    p: 'med',
    pcolor: 'var(--c-tertiary-2)',
    icon: 'chatBubble',
    t: '« merci pour cette homélie 🙏 »',
    sub: 'Modération a priori · Homélie 5e dim. Pâques',
    tag: 'auto',
    time: 'il y a 3 h',
    unread: true,
  },
  {
    p: 'med',
    pcolor: 'var(--c-tertiary-2)',
    icon: 'chatBubble',
    t: '« Question : à quelle heure exactement ?… »',
    sub: 'Modération a priori · Veillée Pentecôte',
    tag: 'auto',
    time: 'il y a 5 h',
  },
  {
    p: 'med',
    pcolor: 'var(--c-tertiary-2)',
    icon: 'verified',
    t: 'Demande vérification — François P.',
    sub: 'Paroissien Bethléem · cas litigieux',
    tag: 'vérif.',
    time: 'hier',
  },
]

export function DashboardModerateur() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar role="moderateur" badge={9} />

      <div className="c-scroll">
        <div style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role="moderateur" />
          </div>
          <Display size={26}>
            File de <span className="display-italic">modération</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            <strong style={{ color: 'var(--c-text)' }}>9 items</strong> à traiter — temps moyen 4
            min · objectif 5 min/item.
          </p>
        </div>

        <div
          style={{
            padding: '0 16px 10px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}
        >
          <TodoCard
            icon={<I.flag size={15} />}
            count="2"
            label="Signalements urgents"
            urgent
            color="var(--c-warning)"
          />
          <TodoCard icon={<I.chatBubble size={15} />} count="5" label="Commentaires" />
          <TodoCard icon={<I.verified size={15} />} count="2" label="Comptes" />
        </div>

        {/* Filter chips */}
        <div
          style={{
            padding: '10px 16px 4px',
            display: 'flex',
            gap: 6,
            alignItems: 'center',
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Tout · 9</span>
          <span className="chip outline">Urgent · 2</span>
          <span className="chip outline">Comm. · 5</span>
          <span className="chip outline">Comptes · 2</span>
        </div>

        {/* Inbox list */}
        <div
          style={{
            padding: '8px 16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {items.map((it, i) => {
            const Icon = I[it.icon]
            return (
              <div
                key={i}
                style={{
                  background: it.unread ? 'var(--c-surface)' : 'transparent',
                  borderRadius: 12,
                  border: it.unread ? '1px solid var(--c-border)' : '1px solid transparent',
                  padding: '10px 12px',
                  display: 'flex',
                  gap: 10,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: `${it.pcolor}1A`,
                    color: it.pcolor,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={13} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: it.unread ? 600 : 400,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {it.t}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--c-text-muted)',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {it.time}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 3 }}>
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 999,
                        background: `${it.pcolor}1F`,
                        color: it.pcolor,
                        textTransform: 'uppercase',
                      }}
                    >
                      {it.tag}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        color: 'var(--c-text-muted)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {it.sub}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <CNavbar active="moderation" role="moderateur" badge={{ moderation: 9 }} />
    </CFrame>
  )
}
