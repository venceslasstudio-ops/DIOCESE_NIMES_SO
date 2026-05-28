import Link from 'next/link'
import { BadgeCheck, Flag, MessageSquare } from 'lucide-react'
import { Display } from '@/components/ui/display'
import { RoleBadge } from '@/components/ui/role-badge'
import { TodoCard } from '@/components/ui/kpi-tile'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getModerateurDashboard } from '@/lib/data/get-dashboard-moderateur'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

function motifColor(motif: string | null): string {
  switch (motif) {
    case 'inapproprie':
    case 'spam':
      return 'var(--c-warning)'
    case 'faux_profil':
      return 'var(--c-tertiary-2)'
    default:
      return 'var(--c-text-muted)'
  }
}

export default async function DashboardModerateurPage() {
  const user = await getCurrentUser()
  const data = await getModerateurDashboard()
  return (
    <>
      <CTopBar
        badge={data.totalQueue}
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
            <strong style={{ color: 'var(--c-text)' }}>{data.totalQueue} items</strong> à traiter —
            objectif 5 min/item.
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
            count={String(data.counts.signalementsUrgents)}
            label="Signalements urgents"
            urgent={data.counts.signalementsUrgents > 0}
            color="var(--c-warning)"
          />
          <TodoCard
            icon={<MessageSquare size={15} />}
            count={String(data.counts.commentairesSignales)}
            label="Commentaires"
          />
          <TodoCard
            icon={<BadgeCheck size={15} />}
            count={String(data.counts.comptesVerification)}
            label="Comptes"
          />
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
          <span className="chip dark">Tout · {data.totalQueue}</span>
          <span className="chip outline">Urgent · {data.counts.signalementsUrgents}</span>
          <span className="chip outline">Comm. · {data.counts.commentairesSignales}</span>
          <span className="chip outline">Comptes · {data.counts.comptesVerification}</span>
        </div>

        <div
          style={{
            padding: '8px 16px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {data.recentSignalements.length === 0 ? (
            <div
              className="surface"
              style={{
                padding: 20,
                textAlign: 'center',
                fontSize: 12,
                color: 'var(--c-text-muted)',
              }}
            >
              Aucun signalement en attente. Bonne journée !
            </div>
          ) : (
            data.recentSignalements.map((it) => {
              const color = motifColor(it.motif)
              const isUnread = it.statut === 'en_attente'
              return (
                <Link
                  key={it.id}
                  href={`/moderation/signalements/${String(it.id)}`}
                  style={{
                    background: isUnread ? 'var(--c-surface)' : 'transparent',
                    borderRadius: 12,
                    border: isUnread ? '1px solid var(--c-border)' : '1px solid transparent',
                    padding: '10px 12px',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 8,
                      background: `color-mix(in srgb, ${color} 12%, transparent)`,
                      color,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {it.type === 'commentaire' ? <MessageSquare size={13} /> : <Flag size={13} />}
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
                          fontWeight: isUnread ? 600 : 400,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {it.details ?? `Signalement ${it.type ?? ''} #${String(it.id)}`}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          color: 'var(--c-text-muted)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {formatTimeCompactFr(it.createdAt)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 3 }}>
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 600,
                          padding: '1px 6px',
                          borderRadius: 999,
                          background: `color-mix(in srgb, ${color} 14%, transparent)`,
                          color,
                          textTransform: 'uppercase',
                        }}
                      >
                        {it.motif ?? 'autre'}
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
                        {it.signalePar ? `par ${it.signalePar.nom}` : 'signalement anonyme'}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })
          )}
        </div>
      </main>
    </>
  )
}
