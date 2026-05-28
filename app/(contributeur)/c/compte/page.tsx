/* eslint-disable jsx-a11y/aria-role */
import {
  Avatar,
  CFrame,
  CNavbar,
  CTopBar,
  RoleBadge,
  StatusBar,
} from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Mon compte' }

const ACCOUNT_ROWS = [
  { l: 'Nom & photo', v: 'Modifier' },
  { l: 'Adresse e-mail', v: 'olivier.martin@…' },
  { l: 'Mes paroisses', v: '5 paroisses · changer →' },
  { l: 'Mon rôle', v: 'Prêtre · ordonné 2009' },
]

const NOTIF_PREFS = [
  { l: 'Nouveau signalement', on: true },
  { l: 'Brouillon à valider (équipe)', on: true },
  { l: 'Compte à vérifier', on: true },
  { l: 'Nouvelle intention de prière', on: false },
  { l: 'Récap quotidien (8h)', on: true },
]

const SECU_ROWS = [
  { l: 'Sessions actives', v: '2 appareils' },
  { l: 'Délégation temporaire', v: 'Non · pendant vacances ?' },
  { l: 'Téléchargements mes données', v: 'RGPD' },
]

const THEMES = [
  { i: <I.sun size={14} />, t: 'Clair' },
  { i: <I.moon size={14} />, t: 'Sombre' },
  { i: <I.sparkles size={14} />, t: 'Auto', on: true },
]

export default function MonComptePage() {
  return (
    <CFrame>
      <StatusBar />
      <CTopBar role="pretre" back="/c" title="Mon compte" />

      <div className="c-scroll" style={{ paddingBottom: 110 }}>
        {/* Profil card */}
        <div style={{ padding: '0 16px 14px' }}>
          <div className="surface" style={{ padding: 18, textAlign: 'center' }}>
            <div style={{ position: 'relative', display: 'inline-block', marginBottom: 12 }}>
              <Avatar name="Olivier Martin" size={80} color="var(--p-bethleem)" />
              <button
                type="button"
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
                <I.image size={12} />
              </button>
            </div>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 20, fontWeight: 500 }}>
              P. Olivier Martin
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
              olivier.martin@nimes-sud.catholique.fr
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 10 }}>
              <RoleBadge role="pretre" />
              <span className="chip outline" style={{ fontSize: 9.5 }}>
                5 paroisses
              </span>
            </div>
          </div>
        </div>

        <div className="micro" style={{ color: 'var(--c-text-muted)', padding: '8px 16px 8px' }}>
          Compte
        </div>
        <div style={{ padding: '0 14px' }}>
          <div className="surface" style={{ padding: '0 14px' }}>
            {ACCOUNT_ROWS.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < ACCOUNT_ROWS.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                  {r.v} <I.chevronRight size={12} />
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
            {NOTIF_PREFS.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < NOTIF_PREFS.length - 1 ? '1px solid var(--c-border)' : 'none',
                }}
              >
                <span style={{ fontSize: 12.5 }}>{r.l}</span>
                <div className={`toggle ${r.on ? 'on' : ''}`}>
                  <div className="knob" />
                </div>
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
              {THEMES.map((o) => (
                <span
                  key={o.t}
                  className={o.on ? 'chip dark' : 'chip outline'}
                  style={{ flex: 1, justifyContent: 'center', height: 34, padding: '0 12px' }}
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
            {SECU_ROWS.map((r, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: i < SECU_ROWS.length - 1 ? '1px solid var(--c-border)' : 'none',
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
                  {r.v} <I.chevronRight size={12} />
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-block"
            style={{
              marginTop: 20,
              color: 'var(--c-warning)',
              border: '1px solid var(--c-warning)',
              background: 'transparent',
            }}
          >
            <I.logout size={14} /> Se déconnecter
          </button>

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
      </div>

      <CNavbar active="plus" role="pretre" badge={{}} />
    </CFrame>
  )
}
