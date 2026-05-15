'use client'

import {
  I,
  ChevLeft,
  ChevRight,
  ChevDown,
  Frame,
  StatusBar,
  AppBar,
  Navbar,
  SectionHead,
  Avatar,
  PARISHES,
} from './shared'

// ─────────────────────────────────────────────────────────────
// /messagerie — inbox
// ─────────────────────────────────────────────────────────────
export const ScreenMessagerie = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Messages"
      subtitle="3 conversations"
      action={<I.search size={20} />}
      back={false}
    />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '6px 16px 0' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 14px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-neutral-100)',
          }}
        >
          <I.search size={16} color="var(--c-text-muted)" />
          <span style={{ fontSize: 13.5, color: 'var(--c-text-muted)', flex: 1 }}>Rechercher</span>
        </div>
      </div>
      <div style={{ padding: '6px 0' }}>
        {[
          {
            n: 'Père Olivier',
            m: 'Bien sûr, on peut se voir demain matin à la sacristie après la messe de 9h.',
            t: '14:32',
            unread: 2,
            paroisse: 'Bethléem',
            col: 'var(--p-bethleem)',
          },
          {
            n: 'Catherine Mouret',
            m: 'Merci pour ton inscription à la chorale ! Première répétition mardi 🎵',
            t: 'hier',
            unread: 0,
            paroisse: 'Bethléem',
            col: 'var(--p-bethleem)',
          },
          {
            n: 'Lucas Roche',
            m: "J'ai vu ton annonce pour le covoiturage Lourdes, ça m'intéresse !",
            t: 'lun.',
            unread: 0,
            paroisse: 'NDE',
            col: 'var(--p-nde)',
          },
          {
            n: 'Équipe pastorale',
            m: 'Ta demande de baptême a été reçue. Nous te recontactons sous 48h.',
            t: '8 mai',
            unread: 0,
            paroisse: 'Bethléem',
            col: 'var(--p-bethleem)',
          },
        ].map((c, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              gap: 12,
              padding: '12px 16px',
              background: c.unread > 0 ? 'rgba(122,158,126,0.06)' : 'transparent',
              borderBottom: '1px solid var(--c-divider)',
              alignItems: 'flex-start',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Avatar name={c.n} size={42} />
              <span
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  background: c.col,
                  border: '2px solid var(--c-bg)',
                }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span style={{ fontSize: 14, fontWeight: c.unread > 0 ? 700 : 600 }}>{c.n}</span>
                <span
                  style={{
                    fontSize: 11,
                    color: c.unread > 0 ? 'var(--c-secondary)' : 'var(--c-text-faint)',
                    fontWeight: c.unread > 0 ? 600 : 400,
                  }}
                >
                  {c.t}
                </span>
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: c.unread > 0 ? 'var(--c-text)' : 'var(--c-text-muted)',
                  fontWeight: c.unread > 0 ? 500 : 400,
                  lineHeight: 1.4,
                  marginTop: 2,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {c.m}
              </div>
            </div>
            {c.unread > 0 && (
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 9,
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 600,
                  lineHeight: '18px',
                  textAlign: 'center',
                  flexShrink: 0,
                }}
              >
                {c.unread}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /messagerie/[id] — thread
// ─────────────────────────────────────────────────────────────
export const ScreenThread = () => (
  <Frame>
    <StatusBar />
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 12px 12px',
        borderBottom: '1px solid var(--c-divider)',
      }}
    >
      <button
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'transparent',
        }}
      >
        <ChevLeft size={20} />
      </button>
      <Avatar name="Père Olivier" size={36} color="var(--c-secondary)" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>Père Olivier</div>
        <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Bethléem · en ligne</div>
      </div>
      <I.phone size={20} color="var(--c-text-muted)" />
      <I.kebab size={20} color="var(--c-text-muted)" />
    </div>
    <div className="screen-scroll" style={{ padding: '16px 12px', background: 'var(--c-bg)' }}>
      <div
        style={{
          textAlign: 'center',
          fontSize: 11,
          color: 'var(--c-text-faint)',
          margin: '8px 0 16px',
        }}
      >
        14 mai · 09:24
      </div>

      {[
        {
          from: 'other',
          m: "Bonjour Père, je vous écris au sujet du baptême de notre fille Margaux. Pourrions-nous convenir d'un rendez-vous ?",
          t: undefined as string | undefined,
        },
        {
          from: 'me',
          m: 'Bonjour Sarah, avec plaisir ! Quelle date préféreriez-vous ?',
          t: undefined as string | undefined,
        },
        {
          from: 'other',
          m: 'Serait-il possible mercredi prochain dans la matinée ?',
          t: undefined as string | undefined,
        },
        {
          from: 'me',
          m: 'Bien sûr, on peut se voir demain matin à la sacristie après la messe de 9h. Cela vous convient-il ?',
          t: '14:32' as string | undefined,
        },
      ].map((b, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            justifyContent: b.from === 'me' ? 'flex-end' : 'flex-start',
            marginBottom: 6,
            gap: 6,
            alignItems: 'flex-end',
          }}
        >
          {b.from === 'other' && (
            <Avatar name="Père Olivier" size={26} color="var(--c-secondary)" />
          )}
          <div
            style={{
              maxWidth: '72%',
              padding: '8px 12px',
              borderRadius: 18,
              background: b.from === 'me' ? 'var(--c-secondary)' : 'var(--c-surface)',
              color: b.from === 'me' ? '#fff' : 'var(--c-text)',
              border: b.from === 'me' ? 'none' : '1px solid var(--c-border)',
              fontSize: 13.5,
              lineHeight: 1.4,
              borderBottomRightRadius: b.from === 'me' ? 4 : 18,
              borderBottomLeftRadius: b.from === 'me' ? 18 : 4,
            }}
          >
            {b.m}
            {b.t && (
              <div
                style={{
                  fontSize: 10,
                  opacity: 0.7,
                  marginTop: 4,
                  textAlign: 'right',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 3,
                }}
              >
                {b.t} <I.check size={12} />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
    <div
      style={{
        padding: '8px 12px 12px',
        borderTop: '1px solid var(--c-divider)',
        background: 'var(--c-bg)',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      <button
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'var(--c-neutral-100)',
          color: 'var(--c-text-muted)',
        }}
      >
        <I.plus size={18} />
      </button>
      <div
        style={{
          flex: 1,
          minHeight: 38,
          padding: '10px 14px',
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
          fontSize: 13.5,
          color: 'var(--c-text-muted)',
        }}
      >
        Message…
      </div>
      <button
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'var(--c-secondary)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <I.mic size={16} />
      </button>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /notifications
// ─────────────────────────────────────────────────────────────
interface NotifItemProps {
  ic: keyof typeof I
  col: string
  t: string
  b: string
  time: string
  unread?: boolean
  group?: string
}

const NotifItem = ({ ic, col, t, b, time, unread, group }: NotifItemProps) => {
  const Ic = I[ic]
  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        padding: '12px 16px',
        background: unread ? 'rgba(122,158,126,0.06)' : 'transparent',
        borderBottom: '1px solid var(--c-divider)',
        position: 'relative',
      }}
    >
      {unread && (
        <span
          style={{
            position: 'absolute',
            left: 6,
            top: '50%',
            width: 5,
            height: 5,
            borderRadius: 3,
            background: 'var(--c-secondary)',
            transform: 'translateY(-50%)',
          }}
        />
      )}
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 'var(--r-2)',
          background: `color-mix(in srgb, ${col} 14%, transparent)`,
          color: col,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Ic size={20} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: unread ? 600 : 500 }}>{t}</div>
        <div
          style={{
            fontSize: 12.5,
            color: 'var(--c-text-muted)',
            marginTop: 2,
            lineHeight: 1.4,
            opacity: unread ? 1 : 0.8,
          }}
        >
          {b}
        </div>
        {group && (
          <button
            style={{
              marginTop: 6,
              fontSize: 11.5,
              color: 'var(--c-secondary)',
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            Voir les {group} <ChevDown size={11} />
          </button>
        )}
      </div>
      <span style={{ fontSize: 11, color: 'var(--c-text-faint)', flexShrink: 0 }}>{time}</span>
    </div>
  )
}

export const ScreenNotifications = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Notifications"
      subtitle="3 nouvelles"
      action={
        <button
          style={{
            fontSize: 12,
            color: 'var(--c-secondary)',
            background: 'transparent',
            border: 'none',
          }}
        >
          Tout lu
        </button>
      }
      back={false}
    />
    <div style={{ display: 'flex', gap: 4, padding: '6px 16px 8px' }}>
      <span
        className="pill"
        style={{
          background: 'var(--c-secondary)',
          color: '#fff',
          borderColor: 'var(--c-secondary)',
        }}
      >
        Toutes · 24
      </span>
      <span className="pill">Non lues · 3</span>
    </div>
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div className="micro" style={{ padding: '8px 16px 6px' }}>
        Aujourd'hui
      </div>
      <NotifItem
        ic="mega"
        col="var(--p-bethleem)"
        unread
        t="Nouvelle annonce à Bethléem"
        b="Veillée d'adoration vendredi 17 mai à 20h30."
        time="2 h"
      />
      <NotifItem
        ic="headphones"
        col="var(--p-stpierre)"
        unread
        t="Nouvelle homélie — P. Jean"
        b="« Le bon Pasteur » — 9 min, audio disponible."
        time="3 h"
      />
      <NotifItem
        ic="handHeart"
        col="var(--p-nde)"
        unread
        t="Mission urgente à NDE"
        b="Accompagner les répétitions de chant pour la Pentecôte."
        time="5 h"
      />

      <div className="micro" style={{ padding: '14px 16px 6px' }}>
        Cette semaine
      </div>
      <NotifItem
        ic="chatBubble"
        col="var(--c-violet)"
        t="Nouveau message de Catherine Mouret"
        b="Merci pour ton inscription à la chorale ! Première répétition mardi 🎵"
        time="hier"
      />
      <NotifItem
        ic="mega"
        col="var(--p-bethleem)"
        group="3 annonces"
        t="3 nouvelles annonces — Bethléem"
        b="Kermesse, brocante, retraite spirituelle"
        time="hier"
      />
      <NotifItem
        ic="candle"
        col="var(--c-or)"
        t="Ton intention a été publiée"
        b="Merci pour ta confiance. Tu peux la consulter dans le feed des intentions."
        time="lun."
      />
      <NotifItem
        ic="calendar"
        col="var(--p-caissargues)"
        t="Rappel : kermesse samedi"
        b="Samedi 18 mai · 10h–18h · Salle Saint-Côme"
        time="lun."
      />

      <div className="micro" style={{ padding: '14px 16px 6px' }}>
        Plus ancien
      </div>
      <NotifItem
        ic="verified"
        col="var(--c-secondary)"
        t="Ton compte a été vérifié ✓"
        b="Bienvenue ! Tu peux maintenant commenter, t'inscrire et envoyer des messages."
        time="5 mai"
      />
    </div>
    <Navbar active="notifs" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /parametres — hub
// ─────────────────────────────────────────────────────────────
interface SettingsRowProps {
  ic: keyof typeof I
  col: string
  t: string
  badge?: string
  last?: boolean
  danger?: boolean
}

const SettingsRow = ({ ic, col, t, badge, last, danger }: SettingsRowProps) => {
  const Ic = I[ic]
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 14px',
        minHeight: 50,
        borderBottom: last ? 'none' : '0.5px solid var(--c-divider)',
      }}
    >
      <div
        style={{
          width: 30,
          height: 30,
          borderRadius: 'var(--r-2)',
          background: `color-mix(in srgb, ${col} 14%, transparent)`,
          color: col,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Ic size={16} />
      </div>
      <div
        style={{
          flex: 1,
          fontSize: 14,
          fontWeight: 500,
          color: danger ? 'var(--c-urgent)' : 'var(--c-text)',
        }}
      >
        {t}
      </div>
      {badge && <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{badge}</span>}
      <ChevRight size={14} color="var(--c-text-faint)" />
    </div>
  )
}

export const ScreenParametres = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Paramètres" back={false} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '6px 16px 0' }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name="Marie Reynaud" size={56} color="var(--p-bethleem)" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>Marie Reynaud</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
                marie.reynaud@gmail.com
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 5 }}>
                <span className="badge" style={{ background: 'var(--c-secondary)', color: '#fff' }}>
                  <I.verified size={11} /> Vérifiée
                </span>
                <span className="pill" style={{ fontSize: 10.5, padding: '2px 8px' }}>
                  <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
                  Bethléem
                </span>
              </div>
            </div>
          </div>
          <button
            className="btn btn-secondary btn-block"
            style={{ marginTop: 14, padding: '10px', fontSize: 13 }}
          >
            <I.logout size={14} /> Se déconnecter
          </button>
        </div>
      </div>

      <SectionHead>Préférences</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <SettingsRow ic="user" col="var(--p-bethleem)" t="Profil" badge="Complet ✓" />
          <SettingsRow ic="bell" col="var(--p-nde)" t="Notifications" badge="Push activé" />
          <SettingsRow ic="palette" col="var(--p-caissargues)" t="Apparence" badge="Auto · 16px" />
          <SettingsRow ic="calendar" col="var(--p-stcesaire)" t="Calendriers" badge="2 tokens" />
          <SettingsRow
            ic="shield"
            col="var(--p-stpierre)"
            t="Confidentialité"
            badge="Paroisse"
            last
          />
        </div>
      </div>

      <SectionHead>Compte</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <SettingsRow ic="verified" col="var(--c-secondary)" t="Vérification" badge="✓ Vérifiée" />
          <SettingsRow
            ic="briefcase"
            col="var(--c-text-muted)"
            t="Compte & données"
            badge="Actif"
            last
          />
        </div>
      </div>

      <SectionHead>Aide</SectionHead>
      <div style={{ padding: '0 16px 24px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <SettingsRow ic="info" col="var(--c-secondary)" t="À propos" />
          <SettingsRow ic="chatBubble" col="var(--c-secondary)" t="Contacter le support" />
          <SettingsRow ic="book" col="var(--c-secondary)" t="Mentions légales & CGU" last />
        </div>
        <div
          style={{
            textAlign: 'center',
            fontSize: 11,
            color: 'var(--c-text-faint)',
            marginTop: 16,
            fontFamily: 'var(--ff-mono)',
          }}
        >
          v1.0.0 · nimes-sud.catholique.fr
        </div>
      </div>
    </div>
    <Navbar active="parametres" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /parametres/profil
// ─────────────────────────────────────────────────────────────
export const ScreenProfil = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Profil"
      subtitle="Enregistré ✓"
      action={<I.check size={20} color="var(--c-secondary)" />}
    />
    <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 0 8px' }}>
        <div style={{ position: 'relative' }}>
          <Avatar name="Marie Reynaud" size={104} color="var(--p-bethleem)" />
          <button
            style={{
              position: 'absolute',
              bottom: 2,
              right: 2,
              width: 32,
              height: 32,
              borderRadius: 16,
              background: 'var(--c-secondary)',
              color: '#fff',
              border: '3px solid var(--c-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.plus size={16} />
          </button>
        </div>
      </div>
      <div
        style={{
          textAlign: 'center',
          fontSize: 12,
          color: 'var(--c-secondary)',
          textDecoration: 'underline',
          marginTop: 6,
        }}
      >
        Choisir un avatar saint
      </div>

      <div className="card" style={{ marginTop: 18, padding: 14 }}>
        <label className="micro">Nom complet</label>
        <div
          style={{
            marginTop: 4,
            padding: '10px 0',
            borderBottom: '1px solid var(--c-divider)',
            fontSize: 14.5,
          }}
        >
          Marie Reynaud
        </div>
        <div style={{ marginTop: 14 }} className="micro">
          Bio
        </div>
        <div
          style={{ marginTop: 4, fontSize: 14, lineHeight: 1.5, color: 'var(--c-text-secondary)' }}
        >
          Paroissienne de Bethléem depuis 12 ans. Engagée dans la chorale et le caté CE2.
        </div>
        <div
          style={{
            marginTop: 8,
            textAlign: 'right',
            fontSize: 11,
            color: 'var(--c-text-faint)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          118 / 500
        </div>
      </div>

      <div className="card" style={{ marginTop: 10, padding: 14 }}>
        <label className="micro">Paroisse principale</label>
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
          <span style={{ fontSize: 14, fontWeight: 500, flex: 1 }}>Bethléem</span>
          <ChevDown size={16} color="var(--c-text-muted)" />
        </div>
      </div>

      <SectionHead>Lecture seule</SectionHead>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '12px 14px',
            borderBottom: '0.5px solid var(--c-divider)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)' }}>Email</span>
          <span>marie.reynaud@gmail.com</span>
        </div>
        <div
          style={{
            padding: '12px 14px',
            borderBottom: '0.5px solid var(--c-divider)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)' }}>Rôle</span>
          <span>Paroissienne vérifiée</span>
        </div>
        <div
          style={{
            padding: '12px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13.5,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)' }}>Inscrite depuis</span>
          <span>mars 2024</span>
        </div>
      </div>
    </div>
    <Navbar active="parametres" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /parametres/notifications — préférences
// ─────────────────────────────────────────────────────────────
interface SwitchProps {
  on?: boolean
  c?: string
}

const Switch = ({ on = false, c = 'var(--c-secondary)' }: SwitchProps) => (
  <span
    style={{
      width: 40,
      height: 24,
      borderRadius: 'var(--r-pill)',
      background: on ? c : 'var(--c-neutral-200)',
      position: 'relative',
      transition: 'background .15s',
      flexShrink: 0,
    }}
  >
    <span
      style={{
        ...(on ? { right: 2 } : { left: 2 }),
        position: 'absolute',
        top: 2,
        width: 20,
        height: 20,
        borderRadius: '50%',
        background: '#fff',
        boxShadow: 'var(--sh-1)',
      }}
    />
  </span>
)

export const ScreenNotifPrefs = () => {
  const rows: Array<[string, boolean, boolean]> = [
    ['Annonces', true, false],
    ['Homélies', true, true],
    ['Événements', true, false],
    ['Missions bénévolat', true, false],
    ['Intentions', false, false],
    ['Commentaires', false, true],
    ['Messages privés', true, false],
    ['Vie paroissiale', true, true],
  ]
  return (
    <Frame>
      <StatusBar />
      <AppBar title="Notifications" subtitle="Enregistré ✓" />
      <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 16px' }}>
        <SectionHead>Quels types ?</SectionHead>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '8px 14px',
              background: 'var(--c-neutral-100)',
              display: 'flex',
              gap: 12,
              fontSize: 10,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: 0.06,
              color: 'var(--c-text-muted)',
            }}
          >
            <span style={{ flex: 1 }}>Type</span>
            <span style={{ width: 50, textAlign: 'center' }}>Push</span>
            <span style={{ width: 50, textAlign: 'center' }}>Email</span>
          </div>
          {rows.map(([t, push, email], i, a) => (
            <div
              key={t}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px 14px',
                borderBottom: i < a.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                gap: 12,
              }}
            >
              <span style={{ flex: 1, fontSize: 13.5 }}>{t}</span>
              <span style={{ width: 50, display: 'flex', justifyContent: 'center' }}>
                <Switch on={push} />
              </span>
              <span style={{ width: 50, display: 'flex', justifyContent: 'center' }}>
                <Switch on={email} />
              </span>
            </div>
          ))}
        </div>

        <SectionHead>Quelles paroisses ?</SectionHead>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {PARISHES.slice(1).map((p, i, a) => (
            <div
              key={p.slug}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px 14px',
                borderBottom: i < a.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
              }}
            >
              <span className="dot" style={{ background: p.couleur, marginRight: 10 }} />
              <span style={{ flex: 1, fontSize: 13.5 }}>{p.nom}</span>
              <Switch on={p.slug === 'bethleem' || p.slug === 'nde'} />
            </div>
          ))}
        </div>

        <SectionHead>Digest hebdo</SectionHead>
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Email du mercredi</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>Envoyé à 21h</div>
            </div>
            <Switch on={true} />
          </div>
        </div>

        <SectionHead>Heures calmes</SectionHead>
        <div className="card" style={{ padding: 14 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <span style={{ fontSize: 13.5 }}>Pas de push entre…</span>
            <Switch on={true} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 'var(--r-2)',
                background: 'var(--c-neutral-100)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>DÉBUT</div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  fontFamily: 'var(--ff-mono)',
                  marginTop: 2,
                }}
              >
                22:00
              </div>
            </div>
            <div
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 'var(--r-2)',
                background: 'var(--c-neutral-100)',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>FIN</div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  fontFamily: 'var(--ff-mono)',
                  marginTop: 2,
                }}
              >
                07:00
              </div>
            </div>
          </div>
        </div>
        <div style={{ height: 24 }} />
      </div>
      <Navbar active="parametres" badge={3} />
    </Frame>
  )
}

// ─────────────────────────────────────────────────────────────
// /parametres/apparence
// ─────────────────────────────────────────────────────────────
export const ScreenApparence = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Apparence" subtitle="Enregistré ✓" />
    <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 16px' }}>
      <SectionHead>Thème</SectionHead>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
        {[
          { t: 'Clair', sel: false, bg: '#FCFCFA', fg: '#1B221C' },
          { t: 'Sombre', sel: false, bg: '#1F2421', fg: '#fff' },
          {
            t: 'Auto',
            sel: true,
            bg: 'linear-gradient(135deg, #fff 50%, #1F2421 50%)',
            fg: '#1B221C',
          },
        ].map((o) => (
          <div
            key={o.t}
            style={{
              padding: 4,
              borderRadius: 'var(--r-3)',
              background: o.sel ? 'var(--c-secondary)' : 'transparent',
              border: o.sel ? 'none' : '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                height: 80,
                borderRadius: 'var(--r-2)',
                background: o.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: o.fg,
              }}
            >
              {o.t === 'Sombre' ? (
                <I.moon size={22} />
              ) : o.t === 'Clair' ? (
                <I.sun size={22} />
              ) : (
                <span style={{ fontSize: 18 }}>A</span>
              )}
            </div>
            <div
              style={{
                textAlign: 'center',
                padding: '8px 0',
                fontSize: 13,
                fontWeight: 600,
                color: o.sel ? '#fff' : 'var(--c-text)',
              }}
            >
              {o.t}
            </div>
          </div>
        ))}
      </div>

      <SectionHead>Taille du texte</SectionHead>
      <div className="card" style={{ padding: 16 }}>
        <p
          style={{
            fontSize: 17,
            lineHeight: 1.5,
            fontFamily: 'var(--ff-display)',
            color: 'var(--c-text)',
            margin: 0,
          }}
        >
          « Demeurez en moi, et moi en vous. » — Jn 15, 4
        </p>
        <div
          style={{
            marginTop: 16,
            position: 'relative',
            height: 4,
            borderRadius: 2,
            background: 'var(--c-neutral-200)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: '33%',
              height: '100%',
              borderRadius: 2,
              background: 'var(--c-secondary)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: '33%',
              top: -8,
              width: 20,
              height: 20,
              borderRadius: 10,
              background: 'var(--c-secondary)',
              transform: 'translateX(-10px)',
              boxShadow: 'var(--sh-2)',
            }}
          />
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 10,
            fontSize: 11,
            color: 'var(--c-text-muted)',
          }}
        >
          <span style={{ fontSize: 12 }}>A</span>
          <span style={{ fontWeight: 600, color: 'var(--c-text)' }}>17 px</span>
          <span style={{ fontSize: 18 }}>A</span>
        </div>
      </div>

      <SectionHead>Densité</SectionHead>
      <div
        style={{
          display: 'flex',
          padding: 4,
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
        }}
      >
        <button
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'var(--c-surface)',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: 'var(--sh-1)',
          }}
        >
          Standard
        </button>
        <button
          style={{
            flex: 1,
            padding: '10px',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'transparent',
            color: 'var(--c-text-muted)',
            fontSize: 13,
          }}
        >
          Compacte
        </button>
      </div>

      <SectionHead>Plus</SectionHead>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            padding: '12px 14px',
            borderBottom: '0.5px solid var(--c-divider)',
            alignItems: 'center',
          }}
        >
          <span style={{ flex: 1, fontSize: 13.5 }}>Réduire les mouvements</span>
          <Switch on={false} />
        </div>
        <div style={{ display: 'flex', padding: '12px 14px', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5 }}>Suivre la couleur liturgique</div>
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>
              Violet en Avent/Carême, blanc à Pâques…
            </div>
          </div>
          <Switch on={true} />
        </div>
      </div>
    </div>
    <Navbar active="parametres" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /parametres/confidentialite
// ─────────────────────────────────────────────────────────────
interface RadioOptionProps {
  t: string
  d: string
  sel?: boolean
}

const RadioOption = ({ t, d, sel }: RadioOptionProps) => (
  <div
    style={{
      padding: '12px 14px',
      borderBottom: '0.5px solid var(--c-divider)',
      display: 'flex',
      gap: 12,
      alignItems: 'flex-start',
    }}
  >
    <span
      style={{
        width: 20,
        height: 20,
        borderRadius: '50%',
        border: sel ? '5px solid var(--c-secondary)' : '1.5px solid var(--c-border-strong)',
        background: '#fff',
        flexShrink: 0,
        marginTop: 1,
      }}
    />
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: 13.5, fontWeight: 500 }}>{t}</div>
      <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{d}</div>
    </div>
  </div>
)

export const ScreenConfidentialite = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Confidentialité" />
    <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 16px' }}>
      <SectionHead>Visibilité de mon profil</SectionHead>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <RadioOption t="Privé" d="Seul·e moi peux voir mon profil." />
        <RadioOption t="Ma paroisse" d="Visible par les paroissiens vérifiés de Bethléem." sel />
        <RadioOption t="Tous les vérifiés" d="Visible par tous les paroissiens vérifiés." />
        <RadioOption t="Public" d="Visible sans connexion." />
      </div>

      <SectionHead>Qui peut m'écrire ?</SectionHead>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <RadioOption t="Personne" d="Désactive complètement la messagerie." />
        <RadioOption t="Paroissiens de ma paroisse" d="Bethléem uniquement." sel />
        <RadioOption t="Tous les vérifiés" d="Recommandé pour le bénévolat inter-paroisses." />
      </div>

      <SectionHead>Affichage dans la vie de paroisse</SectionHead>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <RadioOption t="Invisible" d="Ton nom n'apparaît jamais." />
        <RadioOption t="Initiale du nom" d="« Marie R. »" sel />
        <RadioOption t="Nom complet" d="« Marie Reynaud »" />
      </div>

      <SectionHead>Personnes bloquées · 0</SectionHead>
      <div
        className="card"
        style={{ padding: 14, textAlign: 'center', color: 'var(--c-text-muted)', fontSize: 13 }}
      >
        Aucune personne bloquée.
      </div>
      <div style={{ height: 24 }} />
    </div>
    <Navbar active="parametres" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /parametres/verification
// ─────────────────────────────────────────────────────────────
export const ScreenVerification = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Vérification" />
    <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 16px' }}>
      <div
        className="card"
        style={{
          marginTop: 8,
          padding: 18,
          background: 'linear-gradient(160deg, #ECF4E5 0%, var(--c-surface) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.verified size={28} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 18, fontWeight: 500 }}>
              Demande de vérification
            </div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 2 }}>
              Pour participer pleinement à la communauté.
            </div>
          </div>
        </div>
        <p
          style={{
            fontSize: 13,
            color: 'var(--c-text-secondary)',
            marginTop: 14,
            lineHeight: 1.55,
          }}
        >
          La vérification te permet de commenter, t'inscrire à des événements, envoyer des messages
          et prendre des missions bénévoles. Un modérateur examine ta demande sous 48 h.
        </p>
      </div>

      <div className="card" style={{ marginTop: 12, padding: 14 }}>
        <label className="micro">Paroisse fréquentée</label>
        <div
          style={{
            marginTop: 8,
            padding: '10px 12px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
          <span style={{ fontSize: 14, flex: 1 }}>Bethléem</span>
          <ChevDown size={14} />
        </div>

        <label className="micro" style={{ marginTop: 16, display: 'block' }}>
          Nom complet
        </label>
        <div
          style={{
            marginTop: 8,
            padding: '10px 12px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            fontSize: 14,
          }}
        >
          Marie Reynaud
        </div>

        <label className="micro" style={{ marginTop: 16, display: 'block' }}>
          Comment on me connaît à la paroisse{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)' }}>(facultatif)</span>
        </label>
        <div
          style={{
            marginTop: 8,
            padding: '10px 12px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            minHeight: 70,
            fontSize: 14,
            color: 'var(--c-text-secondary)',
            lineHeight: 1.5,
            fontStyle: 'italic',
          }}
        >
          Je chante dans la chorale Sainte-Cécile et j'accompagne le caté CE2 avec Catherine Mouret.
        </div>
      </div>

      <button className="btn btn-primary btn-block" style={{ marginTop: 14 }}>
        <I.send size={16} /> Envoyer ma demande
      </button>

      <p style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 14, lineHeight: 1.5 }}>
        En cas de refus, un délai de 48 h s'applique avant une nouvelle tentative. Maximum 2
        demandes par 24 h.
      </p>
    </div>
    <Navbar active="parametres" badge={3} />
  </Frame>
)
