import { BadgeCheck, Flag, MessageSquare } from 'lucide-react'
import type { ReactNode } from 'react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

type InboxItem = {
  pcolor: string
  pic: ReactNode
  t: string
  sub: string
  tag: string
  time: string
  unread?: boolean
}

const INBOX: InboxItem[] = [
  {
    pcolor: 'var(--c-warning)',
    pic: <Flag size={13} />,
    t: "« Tout ça c'est du sale… »",
    sub: 'Comm. signalé · Annonce Kermesse · par M. Vidal',
    tag: 'vulgaire',
    time: 'il y a 18 min',
    unread: true,
  },
  {
    pcolor: 'var(--c-warning)',
    pic: <Flag size={13} />,
    t: "« C'est une honte de demander de l'argent à… »",
    sub: 'Comm. signalé · Campagne Carême · 2 signalements',
    tag: 'diffamation',
    time: 'il y a 42 min',
    unread: true,
  },
  {
    pcolor: 'var(--c-tertiary-2)',
    pic: <BadgeCheck size={13} />,
    t: 'Demande vérification — Catherine D.',
    sub: 'Paroissienne NDE · pièce ID jointe',
    tag: 'vérif.',
    time: 'il y a 1 h',
    unread: true,
  },
  {
    pcolor: 'var(--c-tertiary-2)',
    pic: <MessageSquare size={13} />,
    t: '« merci pour cette homélie 🙏 »',
    sub: 'Modération a priori · Homélie 5e dim. Pâques',
    tag: 'auto',
    time: 'il y a 3 h',
    unread: true,
  },
  {
    pcolor: 'var(--c-tertiary-2)',
    pic: <MessageSquare size={13} />,
    t: '« Question : à quelle heure exactement ?… »',
    sub: 'Modération a priori · Veillée Pentecôte',
    tag: 'auto',
    time: 'il y a 5 h',
  },
  {
    pcolor: 'var(--c-tertiary-2)',
    pic: <BadgeCheck size={13} />,
    t: 'Demande vérification — François P.',
    sub: 'Paroissien Bethléem · cas litigieux',
    tag: 'vérif.',
    time: 'hier',
  },
]

export default function DashboardModerateurPage() {
  return (
    <>
      <CTopBar badge={9} user={{ name: 'Sophie Auriol', color: 'var(--lit-violet)' }} />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 6,
            }}
          >
            <RoleBadge role="moderateur" />
          </div>
          <Display size={26}>
            File de <span className="display-italic">modération</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            <strong style={{ color: 'var(--c-text)' }}>9 items</strong> à traiter — temps moyen 4
            min · objectif 5 min/item.
          </p>
        </section>

        <div
          style={{
            padding: '10px 16px 10px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}
        >
          <TodoCard
            icon={<Flag size={15} />}
            count="2"
            label="Signalements urgents"
            urgent
            color="var(--c-warning)"
          />
          <TodoCard icon={<MessageSquare size={15} />} count="5" label="Commentaires" />
          <TodoCard icon={<BadgeCheck size={15} />} count="2" label="Comptes" />
        </div>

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

        <div
          style={{
            padding: '8px 16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {INBOX.map((it, i) => (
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
                  background: `color-mix(in srgb, ${it.pcolor} 12%, transparent)`,
                  color: it.pcolor,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {it.pic}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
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
                <div
                  style={{
                    display: 'flex',
                    gap: 6,
                    alignItems: 'center',
                    marginTop: 3,
                  }}
                >
                  <span
                    style={{
                      fontSize: 9,
                      fontWeight: 600,
                      padding: '1px 6px',
                      borderRadius: 999,
                      background: `color-mix(in srgb, ${it.pcolor} 14%, transparent)`,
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
          ))}
        </div>
      </main>
    </>
  )
}
