import type { ReactNode } from 'react'
import Link from 'next/link'
import {
  BadgeCheck,
  Bell,
  Calendar,
  Check,
  Eye,
  Flag,
  Flame,
  MessageSquare,
  RefreshCw,
} from 'lucide-react'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { getNotificationsGroupedForUser, type NotificationItem } from '@/lib/data/get-notifications'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

import { markAllNotificationsReadAction } from './actions'

export const dynamic = 'force-dynamic'

function iconForType(type: string): { icon: ReactNode; color: string } {
  switch (type) {
    case 'moderation':
      return { icon: <Flag size={15} />, color: 'var(--c-warning)' }
    case 'annonce':
      return { icon: <Eye size={15} />, color: 'var(--c-or)' }
    case 'commentaire':
      return { icon: <MessageSquare size={15} />, color: 'var(--c-primary)' }
    case 'intention':
      return { icon: <Flame size={15} />, color: 'var(--c-or)' }
    case 'evenement':
      return { icon: <Calendar size={15} />, color: 'var(--c-primary)' }
    case 'homelie':
      return { icon: <Flame size={15} />, color: 'var(--c-tertiary-2)' }
    case 'vie-paroisse':
      return { icon: <BadgeCheck size={15} />, color: 'var(--c-primary)' }
    case 'systeme':
      return { icon: <RefreshCw size={15} />, color: 'var(--c-text-muted)' }
    default:
      return { icon: <Check size={15} />, color: 'var(--c-sage)' }
  }
}

function Row({ n, dim }: { n: NotificationItem; dim?: boolean }) {
  const { icon, color } = iconForType(n.type)
  const isUrgent = !n.read && n.type === 'moderation'
  const body = (
    <div
      style={{
        padding: 12,
        background: !n.read ? 'var(--c-surface)' : 'transparent',
        border: !n.read ? '1px solid var(--c-border)' : 'none',
        borderLeft: isUrgent ? '3px solid var(--c-warning)' : undefined,
        borderRadius: 12,
        display: 'flex',
        gap: 11,
        alignItems: 'center',
        opacity: dim ? 0.85 : 1,
        textDecoration: 'none',
        color: 'inherit',
      }}
    >
      <div
        style={{
          width: dim ? 32 : 36,
          height: dim ? 32 : 36,
          borderRadius: 10,
          background: `color-mix(in srgb, ${color} 12%, transparent)`,
          color,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: !n.read ? 600 : 400,
            lineHeight: 1.25,
          }}
        >
          {n.title}
        </div>
        {n.body && (
          <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 3 }}>{n.body}</div>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 6,
        }}
      >
        <span style={{ fontSize: 10, color: 'var(--c-text-muted)', whiteSpace: 'nowrap' }}>
          {formatTimeCompactFr(n.createdAt)}
        </span>
        {!n.read && (
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: 'var(--c-or)',
            }}
          />
        )}
      </div>
    </div>
  )
  if (n.url) {
    return (
      <Link href={n.url} style={{ textDecoration: 'none', color: 'inherit' }}>
        {body}
      </Link>
    )
  }
  return body
}

export default async function NotificationsPage() {
  const user = await getCurrentUser()
  const groups = user
    ? await getNotificationsGroupedForUser(user.id)
    : { unreadCount: 0, weekCount: 0, urgent: [], now: [], earlier: [], older: [] }

  return (
    <>
      <CTopBar
        back
        title="Notifications"
        subtitle={`${String(groups.unreadCount)} non lue${groups.unreadCount === 1 ? '' : 's'} · ${String(groups.weekCount)} cette semaine`}
        action={
          groups.unreadCount > 0 ? (
            <form action={markAllNotificationsReadAction}>
              <button
                type="submit"
                style={{
                  height: 32,
                  padding: '0 12px',
                  borderRadius: 999,
                  background: 'var(--c-surface)',
                  border: '1px solid var(--c-border)',
                  fontSize: 11,
                  fontWeight: 500,
                  color: 'var(--c-primary)',
                  cursor: 'pointer',
                }}
              >
                Tout marquer
              </button>
            </form>
          ) : null
        }
      />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '4px 14px 10px',
            display: 'flex',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          <span className="chip dark">Tout · {groups.weekCount}</span>
          {groups.urgent.length > 0 && (
            <span
              className="chip outline"
              style={{
                background: 'var(--c-warning-bg)',
                color: 'var(--c-warning)',
                borderColor: 'transparent',
              }}
            >
              Urgent · {groups.urgent.length}
            </span>
          )}
        </div>

        {groups.weekCount === 0 && groups.urgent.length === 0 && (
          <div
            className="surface"
            style={{
              margin: '0 14px',
              padding: 30,
              textAlign: 'center',
              fontSize: 13,
              color: 'var(--c-text-muted)',
            }}
          >
            <Bell size={20} style={{ marginBottom: 8 }} />
            <div>Pas de nouvelle notification.</div>
          </div>
        )}

        {groups.urgent.length > 0 && (
          <>
            <div className="micro" style={{ color: 'var(--c-warning)', padding: '10px 16px 6px' }}>
              Urgent
            </div>
            <div
              style={{
                padding: '0 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {groups.urgent.map((n) => (
                <Row key={n.id} n={n} />
              ))}
            </div>
          </>
        )}

        {groups.now.length > 0 && (
          <>
            <div
              className="micro"
              style={{ color: 'var(--c-text-muted)', padding: '10px 16px 6px' }}
            >
              Maintenant
            </div>
            <div
              style={{
                padding: '0 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {groups.now.map((n) => (
                <Row key={n.id} n={n} />
              ))}
            </div>
          </>
        )}

        {groups.earlier.length > 0 && (
          <>
            <div
              className="micro"
              style={{ color: 'var(--c-text-muted)', padding: '16px 16px 6px' }}
            >
              Plus tôt cette semaine
            </div>
            <div
              style={{
                padding: '0 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {groups.earlier.map((n) => (
                <Row key={n.id} n={n} dim />
              ))}
            </div>
          </>
        )}

        {groups.older.length > 0 && (
          <div style={{ padding: '18px 14px 24px', textAlign: 'center' }}>
            <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
              {groups.older.length} plus anciennes
            </span>
          </div>
        )}
      </main>
    </>
  )
}
