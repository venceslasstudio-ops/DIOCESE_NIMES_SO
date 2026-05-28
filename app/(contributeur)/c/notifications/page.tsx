/* eslint-disable jsx-a11y/aria-role */
import { CFrame, CTopBar, StatusBar } from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Notifications' }

interface Notif {
  icon: IconName
  c: string
  t: string
  s: string
  time: string
  unread?: boolean
  urg?: boolean
}

const NEW: Notif[] = [
  {
    icon: 'flag',
    c: 'var(--c-warning)',
    t: '2 signalements urgents',
    s: 'Modération file · file Bethléem',
    time: 'il y a 18 min',
    unread: true,
    urg: true,
  },
  {
    icon: 'eye',
    c: 'var(--c-or)',
    t: 'Brouillon à valider',
    s: '« Kermesse 2026 » par Claire Roux (NDE)',
    time: 'il y a 2 h',
    unread: true,
  },
  {
    icon: 'verified',
    c: 'var(--c-primary)',
    t: 'Demande de vérification',
    s: 'Catherine Dumont · NDE',
    time: 'il y a 1 h',
    unread: true,
  },
  {
    icon: 'candle',
    c: 'var(--c-or)',
    t: '12 nouvelles intentions de prière',
    s: 'Reçues depuis dimanche dernier',
    time: 'il y a 5 h',
    unread: true,
  },
]

const EARLIER: Notif[] = [
  {
    icon: 'check',
    c: 'var(--c-sage)',
    t: 'Annonce publiée',
    s: '« Pèlerinage Lourdes » · 248 vues',
    time: '09:21',
  },
  {
    icon: 'refresh',
    c: 'var(--c-text-muted)',
    t: 'Sync WordPress OK',
    s: '12 événements poussés',
    time: '08:00',
  },
  {
    icon: 'chatBubble',
    c: 'var(--c-primary)',
    t: 'S. Auriol a clos un signalement',
    s: '« Comm. inapproprié » sur Carême',
    time: '07:42',
  },
]

export default function NotificationsPage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar
        role="pretre"
        back="/c"
        title="Notifications"
        subtitle="4 non lues · 18 cette semaine"
        action={
          <button
            type="button"
            style={{
              height: 32,
              padding: '0 12px',
              borderRadius: 999,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              fontSize: 11,
              fontWeight: 500,
              fontFamily: 'inherit',
            }}
          >
            Tout marquer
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
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 1 }}>
          {NEW.map((n, i) => {
            const Icon = I[n.icon]
            return (
              <div
                key={i}
                style={{
                  padding: 12,
                  background: n.unread ? 'var(--c-surface)' : 'transparent',
                  border: n.unread ? '1px solid var(--c-border)' : 'none',
                  borderLeft: n.urg
                    ? '3px solid var(--c-warning)'
                    : n.unread
                      ? '1px solid var(--c-border)'
                      : 'none',
                  borderRadius: 12,
                  display: 'flex',
                  gap: 11,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    background: `${n.c}1A`,
                    color: n.c,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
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
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 3 }}>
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
                  {n.unread ? (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: 'var(--c-or)',
                      }}
                    />
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '16px 16px 6px' }}>
          Plus tôt aujourd&apos;hui
        </div>
        <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 1 }}>
          {EARLIER.map((n, i) => {
            const Icon = I[n.icon]
            return (
              <div
                key={i}
                style={{
                  padding: 12,
                  opacity: 0.85,
                  display: 'flex',
                  gap: 11,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 10,
                    background: `${n.c}1A`,
                    color: n.c,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 400, lineHeight: 1.25 }}>{n.t}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 3 }}>
                    {n.s}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--c-text-mute2)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {n.time}
                </span>
              </div>
            )
          })}
        </div>

        <div style={{ padding: '18px 14px 24px', textAlign: 'center' }}>
          <button
            type="button"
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
      </div>
    </CFrame>
  )
}
