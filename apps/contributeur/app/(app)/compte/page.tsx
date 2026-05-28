import { ChevronRight, ImageIcon, LogOut, Moon, Sparkles, Sun } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { RoleBadge } from '@/components/ui/role-badge'
import { Toggle } from '@/components/ui/toggle'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { logout } from './actions'

export const dynamic = 'force-dynamic'

const NOTIFS = [
  { l: 'Nouveau signalement', on: true },
  { l: 'Brouillon à valider (équipe)', on: true },
  { l: 'Compte à vérifier', on: true },
  { l: 'Nouvelle intention de prière', on: false },
  { l: 'Récap quotidien (8h)', on: true },
]

const SECURITY = [
  { l: 'Sessions actives', v: '2 appareils' },
  { l: 'Délégation temporaire', v: 'Non · pendant vacances ?' },
  { l: 'Téléchargements mes données', v: 'RGPD' },
]

export default async function ComptePage() {
  const user = await getCurrentUser()
  const displayName = user?.name ?? 'Contributeur'
  const displayEmail = user?.email ?? '—'
  const uiRole = user?.role ?? 'contributeur'
  const COMPTE = [
    { l: 'Nom & photo', v: 'Modifier' },
    { l: 'Adresse e-mail', v: displayEmail },
    { l: 'Mes paroisses', v: '— · à venir' },
    { l: 'Mon rôle', v: user?.rawRole ?? 'En attente de promotion' },
  ]
  return (
    <>
      <CTopBar back title="Mon compte" />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div style={{ padding: '0 16px 14px' }}>
          <div className="surface" style={{ padding: 18, textAlign: 'center' }}>
            <div
              style={{
                position: 'relative',
                display: 'inline-block',
                marginBottom: 12,
              }}
            >
              <Avatar name={displayName} size={80} color="var(--p-bethleem)" />
              <button
                aria-label="Changer la photo"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 26,
                  height: 26,
                  borderRadius: 999,
                  background: 'var(--c-primary)',
                  color: '#F4EFE7',
                  border: '2px solid var(--c-surface)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ImageIcon size={12} />
              </button>
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 20,
                fontWeight: 500,
              }}
            >
              {displayName}
            </div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--c-text-muted)',
                marginTop: 4,
              }}
            >
              {displayEmail}
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 6,
                marginTop: 10,
              }}
            >
              <RoleBadge role={uiRole} />
            </div>
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px 8px' }}>
          Compte
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {COMPTE.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < COMPTE.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 12.5 }}>{r.l}</span>
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    display: 'inline-flex',
                    gap: 4,
                    alignItems: 'center',
                  }}
                >
                  {r.v} <ChevronRight size={12} />
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Notifications
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {NOTIFS.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < NOTIFS.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 12.5 }}>{r.l}</span>
                <Toggle on={r.on} />
              </div>
            ))}
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Apparence
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: 12 }}>
            <div style={{ display: 'flex', gap: 6 }}>
              {[
                { i: <Sun size={14} />, t: 'Clair' },
                { i: <Moon size={14} />, t: 'Sombre' },
                { i: <Sparkles size={14} />, t: 'Auto', on: true },
              ].map((o) => (
                <span
                  key={o.t}
                  className={o.on ? 'chip dark' : 'chip outline'}
                  style={{
                    flex: 1,
                    justifyContent: 'center',
                    height: 34,
                    padding: '0 12px',
                  }}
                >
                  {o.i} {o.t}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '20px 16px 8px' }}>
          Sécurité
        </div>
        <div style={{ padding: '0 14px 24px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {SECURITY.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < SECURITY.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 12.5 }}>{r.l}</span>
                <span
                  style={{
                    fontSize: 11,
                    color: 'var(--c-text-muted)',
                    display: 'inline-flex',
                    gap: 4,
                    alignItems: 'center',
                  }}
                >
                  {r.v} <ChevronRight size={12} />
                </span>
              </div>
            ))}
          </div>

          <form action={logout}>
            <button
              type="submit"
              className="btn btn-ghost btn-block"
              style={{
                marginTop: 20,
                color: 'var(--c-warning)',
                border: '1px solid var(--c-warning)',
                background: 'transparent',
              }}
            >
              <LogOut size={14} /> Se déconnecter
            </button>
          </form>

          <div
            style={{
              textAlign: 'center',
              marginTop: 16,
              fontSize: 9.5,
              color: 'var(--c-text-mute2)',
              fontFamily: 'var(--ff-mono)',
            }}
          >
            admin.nimes-sud.catholique.fr · v1.0.0 · session #4F2A
          </div>
        </div>
      </main>
    </>
  )
}
