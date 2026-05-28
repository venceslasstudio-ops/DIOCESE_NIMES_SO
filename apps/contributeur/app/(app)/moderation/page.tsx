import Link from 'next/link'
import { BadgeCheck, ChevronRight, Flag, MessageSquare, ScrollText, UserX } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const SECTIONS = [
  {
    icon: <Flag size={15} />,
    t: 'Signalements',
    s: '2 urgents · 4 en attente',
    href: '/moderation/signalements/1',
    c: 'var(--c-warning)',
  },
  {
    icon: <BadgeCheck size={15} />,
    t: 'Vérifications de compte',
    s: '2 en attente',
    href: '/moderation/verifications/1',
    c: 'var(--c-primary)',
  },
  {
    icon: <UserX size={15} />,
    t: 'Comptes suspendus',
    s: '4 actifs · 12 historique',
    href: '/moderation/suspendus/1',
    c: 'var(--c-warning)',
  },
  {
    icon: <ScrollText size={15} />,
    t: "Journal d'audit",
    s: '3 425 entrées · 30 j',
    href: '/moderation/audit',
    c: 'var(--c-tertiary-2)',
  },
]

export default function ModerationHubPage() {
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

        <CSecH title="Outils" />
        <div style={{ padding: '0 14px 24px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {SECTIONS.map((it, i) => (
              <Link
                key={it.t}
                href={it.href}
                style={{
                  display: 'flex',
                  padding: '13px 0',
                  borderBottom: i < SECTIONS.length - 1 ? '1px solid var(--c-border)' : 'none',
                  alignItems: 'center',
                  gap: 12,
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: `color-mix(in srgb, ${it.c} 12%, transparent)`,
                    color: it.c,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {it.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{it.t}</div>
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                    }}
                  >
                    {it.s}
                  </div>
                </div>
                <ChevronRight size={14} color="var(--c-text-mute2)" />
              </Link>
            ))}
          </div>
        </div>
      </main>
    </>
  )
}
