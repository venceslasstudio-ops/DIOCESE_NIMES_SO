import type { ReactNode } from 'react'
import { BadgeCheck, Check, Eye, Flag, Flame, MessageSquare, RefreshCw } from 'lucide-react'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

type Notif = {
  icon: ReactNode
  c: string
  t: string
  s: string
  time: string
  unread?: boolean
  urg?: boolean
}

const NOW: Notif[] = [
  {
    icon: <Flag size={15} />,
    c: 'var(--c-warning)',
    t: '2 signalements urgents',
    s: 'Modération file · file Bethléem',
    time: 'il y a 18 min',
    unread: true,
    urg: true,
  },
  {
    icon: <Eye size={15} />,
    c: 'var(--c-or)',
    t: 'Brouillon à valider',
    s: '« Kermesse 2026 » par Claire Roux (NDE)',
    time: 'il y a 2 h',
    unread: true,
  },
  {
    icon: <BadgeCheck size={15} />,
    c: 'var(--c-primary)',
    t: 'Demande de vérification',
    s: 'Catherine Dumont · NDE',
    time: 'il y a 1 h',
    unread: true,
  },
  {
    icon: <Flame size={15} />,
    c: 'var(--c-or)',
    t: '12 nouvelles intentions de prière',
    s: 'Reçues depuis dimanche dernier',
    time: 'il y a 5 h',
    unread: true,
  },
]

const EARLIER: Notif[] = [
  {
    icon: <Check size={15} />,
    c: 'var(--c-sage)',
    t: 'Annonce publiée',
    s: '« Pèlerinage Lourdes » · 248 vues',
    time: '09:21',
  },
  {
    icon: <RefreshCw size={15} />,
    c: 'var(--c-text-muted)',
    t: 'Sync WordPress OK',
    s: '12 événements poussés',
    time: '08:00',
  },
  {
    icon: <MessageSquare size={15} />,
    c: 'var(--c-primary)',
    t: 'S. Auriol a clos un signalement',
    s: '« Comm. inapproprié » sur Carême',
    time: '07:42',
  },
]

function Row({ n, dim }: { n: Notif; dim?: boolean }) {
  return (
    <div
      style={{
        padding: 12,
        background: n.unread ? 'var(--c-surface)' : 'transparent',
        border: n.unread ? '1px solid var(--c-border)' : 'none',
        borderLeft: n.urg ? '3px solid var(--c-warning)' : undefined,
        borderRadius: 12,
        display: 'flex',
        gap: 11,
        alignItems: 'center',
        opacity: dim ? 0.85 : 1,
      }}
    >
      <div
        style={{
          width: dim ? 32 : 36,
          height: dim ? 32 : 36,
          borderRadius: 10,
          background: `color-mix(in srgb, ${n.c} 12%, transparent)`,
          color: n.c,
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {n.icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12.5,
            fontWeight: n.unread ? 600 : 400,
            lineHeight: 1.25,
          }}
        >
          {n.t}
        </div>
        <div
          style={{
            fontSize: 10.5,
            color: 'var(--c-text-muted)',
            marginTop: 3,
          }}
        >
          {n.s}
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 6,
        }}
      >
        <span
          style={{
            fontSize: 10,
            color: 'var(--c-text-muted)',
            whiteSpace: 'nowrap',
          }}
        >
          {n.time}
        </span>
        {n.unread && (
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
}

export default function NotificationsPage() {
  return (
    <>
      <CTopBar
        back
        title="Notifications"
        subtitle="4 non lues · 18 cette semaine"
        action={
          <button
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              fontSize: 11,
              fontWeight: 500,
              color: 'var(--c-primary)',
            }}
          >
            Tout marquer
          </button>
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
          <span className="chip dark">Tout · 18</span>
          <span
            className="chip outline"
            style={{
              background: 'var(--c-warning-bg)',
              color: 'var(--c-warning)',
              borderColor: 'transparent',
            }}
          >
            Urgent · 2
          </span>
          <span className="chip outline">À valider · 3</span>
          <span className="chip outline">Activité équipe</span>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '10px 16px 6px' }}>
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
          {NOW.map((n, i) => (
            <Row key={i} n={n} />
          ))}
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '16px 16px 6px' }}>
          Plus tôt aujourd&apos;hui
        </div>
        <div
          style={{
            padding: '0 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {EARLIER.map((n, i) => (
            <Row key={i} n={n} dim />
          ))}
        </div>

        <div
          style={{
            padding: '18px 14px 24px',
            textAlign: 'center',
          }}
        >
          <button
            className="btn btn-ghost"
            style={{
              height: 36,
              padding: '0 16px',
              color: 'var(--c-text-muted)',
              textTransform: 'none',
              letterSpacing: 0,
              fontSize: 11,
            }}
          >
            Voir les 28 plus anciennes →
          </button>
        </div>
      </main>
    </>
  )
}
