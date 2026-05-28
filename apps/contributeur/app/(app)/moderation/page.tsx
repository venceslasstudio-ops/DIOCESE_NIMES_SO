import Link from 'next/link'
import { BadgeCheck, ChevronRight, Flag, MessageSquare, ScrollText, UserX } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CSecH } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import {
  getModerationCounts,
  getSignalements,
  getSuspendedUsers,
  getVerificationsPendingCount,
} from '@/lib/data/get-moderation'

export const dynamic = 'force-dynamic'

export default async function ModerationHubPage() {
  const user = await getCurrentUser()
  const [counts, recent, suspended, verifPending] = await Promise.all([
    getModerationCounts(),
    getSignalements({ statut: 'en_attente', limit: 1 }),
    getSuspendedUsers({ limit: 1 }),
    getVerificationsPendingCount(),
  ])
  const totalQueue = counts.enAttente + counts.enTraitement
  const firstSignalementId = recent[0]?.id
  const firstSuspendedId = suspended[0]?.id

  const sections = [
    {
      icon: <Flag size={15} />,
      t: 'Signalements',
      s: `${String(counts.urgents)} urgent${counts.urgents === 1 ? '' : 's'} · ${String(counts.enAttente)} en attente`,
      href: firstSignalementId
        ? `/moderation/signalements/${String(firstSignalementId)}`
        : '/moderation',
      c: 'var(--c-warning)',
    },
    {
      icon: <BadgeCheck size={15} />,
      t: 'Vérifications de compte',
      s: `${String(verifPending)} en attente`,
      href: `/moderation/verifications/${String(0)}`,
      c: 'var(--c-primary)',
    },
    {
      icon: <UserX size={15} />,
      t: 'Comptes suspendus',
      s: `${String(suspended.length)} actif${suspended.length === 1 ? '' : 's'}`,
      href: firstSuspendedId ? `/moderation/suspendus/${String(firstSuspendedId)}` : '/moderation',
      c: 'var(--c-warning)',
    },
    {
      icon: <ScrollText size={15} />,
      t: "Journal d'audit",
      s: 'Lecture super-admin · 30 j',
      href: '/moderation/audit',
      c: 'var(--c-tertiary-2)',
    },
  ]

  return (
    <>
      <CTopBar
        badge={totalQueue}
        user={user ? { name: user.name, color: 'var(--lit-violet)' } : undefined}
      />
      <main className="contrib-scroll">
        <section style={{ padding: '0 16px 6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <RoleBadge role="moderateur" />
          </div>
          <Display size={26}>
            File de <span className="display-italic">modération</span>
          </Display>
          <p className="body-sm" style={{ marginTop: 8 }}>
            <strong style={{ color: 'var(--c-text)' }}>
              {totalQueue} item{totalQueue === 1 ? '' : 's'}
            </strong>{' '}
            à traiter — objectif 5 min/item.
          </p>
        </section>

        <div
          style={{
            padding: '10px 16px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}
        >
          <TodoCard
            icon={<Flag size={15} />}
            count={String(counts.urgents)}
            label="Signalements urgents"
            urgent={counts.urgents > 0}
            color="var(--c-warning)"
          />
          <TodoCard
            icon={<MessageSquare size={15} />}
            count={String(counts.enAttente)}
            label="En attente"
          />
          <TodoCard
            icon={<BadgeCheck size={15} />}
            count={String(verifPending)}
            label="Vérifications"
          />
        </div>

        <CSecH title="Outils" />
        <div style={{ padding: '0 14px 24px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {sections.map((it, i) => (
              <Link
                key={it.t}
                href={it.href}
                style={{
                  display: 'flex',
                  padding: '13px 0',
                  borderBottom: i < sections.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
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
