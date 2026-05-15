'use client'

import {
  I,
  ArrRight,
  ChevRight,
  ChatBubble,
  MapPin,
  WifiOff,
  Logo,
  Wordmark,
  StatusBar,
  ParishBar,
  Navbar,
  AppBar,
  Frame,
  SectionHead,
  Display,
  Avatar,
  ImgPlaceholder,
  LiturgPill,
} from './shared'

// ─────────────────────────────────────────────────────────────
// /connexion — Magic link + Google
// ─────────────────────────────────────────────────────────────
export const ScreenConnexion = () => (
  <Frame>
    <StatusBar />
    <div
      className="screen-scroll"
      style={{ display: 'flex', flexDirection: 'column', padding: '24px 24px 40px' }}
    >
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
          <Logo size={72} />
          <div style={{ textAlign: 'center' }}>
            <Display size={26} italic>
              Bienvenue à<br />
              Nîmes Sud-Ouest
            </Display>
            <p
              style={{
                marginTop: 10,
                color: 'var(--c-text-muted)',
                fontSize: 14,
                lineHeight: 1.55,
              }}
            >
              Connecte-toi pour participer à la vie de ta paroisse.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <label
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: 'var(--c-text-secondary)',
              letterSpacing: 0.04,
            }}
          >
            Adresse email
          </label>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              border: '1px solid var(--c-border-strong)',
              borderRadius: 'var(--r-3)',
              padding: '14px 14px',
              background: 'var(--c-surface)',
            }}
          >
            <I.mail size={18} color="var(--c-text-muted)" />
            <span style={{ flex: 1, fontSize: 15, color: 'var(--c-text)' }}>marie@gmail.com</span>
          </div>
          <button className="btn btn-primary btn-block" style={{ marginTop: 4 }}>
            <I.sparkles size={18} /> Recevoir un lien magique
          </button>
        </div>

        <div
          style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--c-text-faint)' }}
        >
          <div style={{ flex: 1, height: 1, background: 'var(--c-divider)' }} />
          <span style={{ fontSize: 11, letterSpacing: 0.12, textTransform: 'uppercase' }}>ou</span>
          <div style={{ flex: 1, height: 1, background: 'var(--c-divider)' }} />
        </div>

        <button className="btn btn-secondary btn-block">
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path
              fill="#4285F4"
              d="M17.6 9.2c0-.6 0-1.2-.2-1.8H9v3.4h4.8c-.2 1.1-.8 2-1.8 2.6v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.4z"
            />
            <path
              fill="#34A853"
              d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.5-1.8.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9V13a9 9 0 0 0 8.1 5z"
            />
            <path
              fill="#FBBC05"
              d="M3.9 10.7A5.4 5.4 0 0 1 3.6 9c0-.6.1-1.2.3-1.7V5h-3A9 9 0 0 0 0 9c0 1.5.3 2.8.9 4z"
            />
            <path
              fill="#EA4335"
              d="M9 3.6c1.3 0 2.5.5 3.5 1.4l2.6-2.6A9 9 0 0 0 .9 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z"
            />
          </svg>
          Continuer avec Google
        </button>

        <p style={{ fontSize: 12, color: 'var(--c-text-faint)', textAlign: 'center' }}>
          Apple plus tard.
        </p>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          fontSize: 11.5,
          color: 'var(--c-text-muted)',
        }}
      >
        <a style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>
          Confidentialité
        </a>
        <span>·</span>
        <a style={{ color: 'inherit', textDecoration: 'underline', textUnderlineOffset: 3 }}>CGU</a>
      </div>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /onboarding — 4 étapes
// ─────────────────────────────────────────────────────────────
const ProgressDots = ({ n = 4, i = 0 }: { n?: number; i?: number }) => (
  <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
    {Array.from({ length: n }).map((_, idx) => (
      <span
        key={idx}
        style={{
          height: 3,
          borderRadius: 'var(--r-pill)',
          width: idx === i ? 20 : 12,
          background: idx <= i ? 'var(--c-secondary)' : 'var(--c-neutral-200)',
          transition: 'all .3s',
        }}
      />
    ))}
  </div>
)

export const ScreenOnboarding1 = () => (
  <Frame>
    <StatusBar />
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 20px 8px' }}>
      <ProgressDots n={4} i={0} />
      <span style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>Passer</span>
    </div>
    <div
      className="screen-scroll"
      style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ display: 'flex', justifyContent: 'center', margin: '24px 0 28px' }}>
        <div
          style={{
            width: 200,
            height: 200,
            borderRadius: '50%',
            background:
              'radial-gradient(circle at 30% 30%, rgba(122,158,126,0.22), transparent 60%), var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Logo size={140} />
        </div>
      </div>
      <Display size={26}>Tout ton ensemble paroissial dans une seule app.</Display>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 12 }}>
        Cinq paroisses, un même chemin. Voici ce que tu peux faire :
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
        {[
          { ic: 'candle' as const, t: 'Prier', d: 'Lectures du jour, homélies, intentions.' },
          { ic: 'people' as const, t: 'Participer', d: 'Calendrier, groupes, missions.' },
          {
            ic: 'mega' as const,
            t: 'Être informé',
            d: 'Annonces, vie paroissiale, notifications.',
          },
        ].map((b) => {
          const Ic = I[b.ic]
          return (
            <div key={b.t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--r-3)',
                  background: 'var(--c-neutral-100)',
                  color: 'var(--c-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Ic size={20} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{b.t}</div>
                <div style={{ color: 'var(--c-text-muted)', fontSize: 13 }}>{b.d}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ flex: 1 }} />
      <button className="btn btn-primary btn-block" style={{ marginTop: 24 }}>
        Continuer <ArrRight size={18} />
      </button>
    </div>
  </Frame>
)

export const ScreenOnboarding2 = () => (
  <Frame>
    <StatusBar />
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 20px 8px' }}>
      <ProgressDots n={4} i={1} />
      <span style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>Passer</span>
    </div>
    <div className="screen-scroll" style={{ padding: '20px 20px 24px' }}>
      <Display size={24}>Quelle paroisse fréquentes-tu&nbsp;?</Display>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 8 }}>
        Tu pourras la changer à tout moment.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 20 }}>
        {[
          { n: 'Bethléem', c: 'var(--p-bethleem)', s: 'Nîmes ouest', sel: true },
          { n: 'Notre-Dame des Enfants', c: 'var(--p-nde)', s: 'Nîmes centre' },
          { n: 'Caissargues', c: 'var(--p-caissargues)', s: 'Sud' },
          { n: 'Saint-Pierre', c: 'var(--p-stpierre)', s: 'Nîmes nord' },
          { n: 'Saint-Césaire', c: 'var(--p-stcesaire)', s: 'Sud-ouest' },
          { n: 'Toutes', c: 'var(--c-secondary)', s: 'Ne pas filtrer', neutral: true },
        ].map((p) => (
          <div
            key={p.n}
            style={{
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: p.sel ? 'var(--c-neutral-100)' : 'var(--c-surface)',
              border: p.sel ? `1.5px solid ${p.c}` : '1px solid var(--c-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              minHeight: 110,
            }}
          >
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: p.c,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {p.neutral ? (
                  <I.people size={18} color="#fff" />
                ) : (
                  <I.cross size={16} color="#fff" />
                )}
              </div>
              {p.sel && <I.check size={18} color={p.c} />}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{p.n}</div>
              <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 2 }}>{p.s}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
    <div style={{ padding: '0 20px 28px' }}>
      <button className="btn btn-primary btn-block">
        Continuer <ArrRight size={18} />
      </button>
    </div>
  </Frame>
)

export const ScreenOnboarding3 = () => (
  <Frame>
    <StatusBar />
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 20px 8px' }}>
      <ProgressDots n={4} i={2} />
      <span style={{ fontSize: 13, color: 'var(--c-text-muted)' }}>Passer</span>
    </div>
    <div
      className="screen-scroll"
      style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column' }}
    >
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 'var(--r-5)',
          background: 'var(--c-neutral-100)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
          marginTop: 12,
          marginBottom: 24,
          color: 'var(--c-secondary)',
        }}
      >
        <I.bell size={36} />
      </div>

      <Display size={24}>
        Ne rien manquer
        <br />
        de ta paroisse.
      </Display>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 10 }}>
        Reçois une notification quand une annonce, homélie ou événement important est publié.
      </p>

      <div className="card" style={{ marginTop: 24, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo size={32} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)' }}>Nîmes Sud-Ouest</div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>
              Souhaite vous envoyer des notifications
            </div>
          </div>
        </div>
        <p style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 8 }}>
          Tu peux personnaliser par type et paroisse plus tard.
        </p>
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button
            className="btn btn-secondary"
            style={{ flex: 1, padding: '10px 12px', fontSize: 13 }}
          >
            Pas maintenant
          </button>
          <button
            className="btn btn-primary"
            style={{ flex: 1.4, padding: '10px 12px', fontSize: 13 }}
          >
            Activer
          </button>
        </div>
      </div>

      <div
        style={{
          marginTop: 18,
          padding: '14px 14px',
          borderRadius: 'var(--r-3)',
          background: 'var(--c-neutral-100)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Digest hebdo par email</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
              Chaque mercredi à 21 h.
            </div>
          </div>
          <span
            style={{
              width: 38,
              height: 22,
              borderRadius: 'var(--r-pill)',
              background: 'var(--c-secondary)',
              position: 'relative',
            }}
          >
            <span
              style={{
                position: 'absolute',
                top: 2,
                right: 2,
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#fff',
              }}
            />
          </span>
        </div>
      </div>

      <div style={{ flex: 1 }} />
      <button className="btn btn-primary btn-block" style={{ marginTop: 24 }}>
        Continuer <ArrRight size={18} />
      </button>
    </div>
  </Frame>
)

export const ScreenOnboarding4 = () => (
  <Frame>
    <StatusBar />
    <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 20px 8px' }}>
      <ProgressDots n={4} i={3} />
    </div>
    <div
      className="screen-scroll"
      style={{ padding: '24px 24px', display: 'flex', flexDirection: 'column' }}
    >
      <Display size={24}>Avant de commencer.</Display>
      <p style={{ color: 'var(--c-text-muted)', fontSize: 14, marginTop: 10 }}>
        Pour participer, tu dois accepter nos conditions. Nous respectons strictement le RGPD : zéro
        tracking individuel, suppression de compte en un clic.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 24 }}>
        {[
          { l: "J'accepte les Conditions générales d'utilisation", link: 'Lire' },
          { l: "J'accepte la politique de confidentialité", link: 'Lire' },
        ].map((c, i) => (
          <label
            key={i}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                border: i === 0 ? 'none' : '1.5px solid var(--c-border-strong)',
                background: i === 0 ? 'var(--c-secondary)' : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: 1,
              }}
            >
              {i === 0 && <I.check size={14} color="#fff" />}
            </div>
            <div style={{ flex: 1, fontSize: 13.5, lineHeight: 1.45 }}>
              {c.l} ·{' '}
              <a style={{ color: 'var(--c-secondary)', textDecoration: 'underline' }}>{c.link}</a>
            </div>
          </label>
        ))}
      </div>

      <p style={{ fontSize: 12, color: 'var(--c-text-faint)', marginTop: 20, lineHeight: 1.5 }}>
        Sous-projet du diocèse de Nîmes — <span className="mono">nimes-catholique.fr</span>
      </p>

      <div style={{ flex: 1 }} />
      <button
        className="btn btn-primary btn-block"
        style={{ marginTop: 24, opacity: 0.55 }}
        disabled
      >
        Terminer <I.check size={18} />
      </button>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /offline
// ─────────────────────────────────────────────────────────────
export const ScreenOffline = () => (
  <Frame>
    <StatusBar />
    <div
      className="screen-scroll"
      style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: 24 }}
    >
      <div
        style={{
          padding: '10px 14px',
          borderRadius: 'var(--r-3)',
          background: 'var(--c-or-soft)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <WifiOff size={18} color="var(--c-or)" />
        <span style={{ fontSize: 13, fontWeight: 500 }}>Hors connexion</span>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          marginTop: 24,
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: '50%',
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--c-text-muted)',
          }}
        >
          <I.candle size={56} />
        </div>
        <Display size={24} style={{ textAlign: 'center' }}>
          Tu es hors connexion
        </Display>
        <p
          style={{ textAlign: 'center', color: 'var(--c-text-muted)', fontSize: 14, maxWidth: 280 }}
        >
          Voici ce qui reste disponible depuis ton appareil :
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[
          { ic: 'home' as const, t: 'Accueil', d: 'Dernière version chargée' },
          { ic: 'book' as const, t: 'Lectures du jour', d: 'Mises en cache 24 h' },
        ].map((c) => {
          const Ic = I[c.ic]
          return (
            <div
              key={c.t}
              className="card"
              style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14 }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-neutral-100)',
                  color: 'var(--c-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ic size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{c.t}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{c.d}</div>
              </div>
              <ChevRight size={18} color="var(--c-text-muted)" />
            </div>
          )
        })}
      </div>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// 404
// ─────────────────────────────────────────────────────────────
export const Screen404 = () => (
  <Frame>
    <StatusBar />
    <div
      className="screen-scroll"
      style={{
        padding: 24,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 96,
          fontWeight: 600,
          color: 'var(--c-neutral-200)',
          lineHeight: 1,
        }}
      >
        404
      </div>
      <Display size={22} style={{ textAlign: 'center', marginTop: 8 }}>
        Cette page n'existe pas
      </Display>
      <p
        style={{
          textAlign: 'center',
          color: 'var(--c-text-muted)',
          fontSize: 14,
          marginTop: 12,
          maxWidth: 280,
        }}
      >
        Le lien est peut-être périmé, ou la page a été déplacée.
      </p>
      <button className="btn btn-primary" style={{ marginTop: 24 }}>
        <I.home size={18} /> Retour à l'accueil
      </button>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// / — Accueil orchestré
// ─────────────────────────────────────────────────────────────
const HomeHero = () => (
  <div
    style={{
      margin: '14px 16px 0',
      padding: 18,
      borderRadius: 'var(--r-5)',
      background: `linear-gradient(160deg, color-mix(in srgb, var(--p-bethleem) 12%, var(--c-surface)) 0%, var(--c-surface) 80%)`,
      border: '1px solid var(--c-border)',
      position: 'relative',
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}
    >
      <span className="pill" style={{ background: 'rgba(255,255,255,0.7)' }}>
        <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
        Bethléem
      </span>
      <LiturgPill couleur="vert" label="vert" />
    </div>
    <div style={{ fontSize: 12, color: 'var(--c-text-muted)', fontWeight: 500 }}>
      Prochaine messe
    </div>
    <Display size={26} style={{ marginTop: 2 }}>
      Dimanche · 10 h 30
    </Display>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        marginTop: 8,
        fontSize: 13.5,
        color: 'var(--c-text-secondary)',
      }}
    >
      <MapPin size={14} color="var(--c-text-muted)" /> Église Bethléem, route d'Arles
    </div>
    <div
      style={{
        marginTop: 14,
        padding: '10px 12px',
        background: 'rgba(122,158,126,0.12)',
        borderRadius: 'var(--r-2)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--c-secondary)' }}>
        dans 2 h 14 min
      </span>
      <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
        Sainte Thérèse de Lisieux
      </span>
    </div>
  </div>
)

const TodayStrip = () => (
  <div>
    <SectionHead>Aujourd'hui</SectionHead>
    <div
      style={{
        display: 'flex',
        gap: 10,
        padding: '0 16px 4px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
    >
      {[
        {
          t: 'Intention du jour',
          tag: 'BOUGIE',
          body: 'Pour les familles éprouvées par la maladie…',
          auth: 'M. R.',
          color: 'var(--c-or-soft)',
          accent: 'var(--c-or)',
          ic: 'candle' as const,
        },
        {
          t: 'Saint du jour',
          tag: 'FÊTE',
          body: "Sainte Thérèse, docteur de l'Église, patronne des missions.",
          auth: '1873 – 1897',
          color: 'var(--c-bleu-soft)',
          accent: 'var(--c-bleu)',
          ic: 'star' as const,
        },
        {
          t: 'Lectures',
          tag: 'AELF',
          body: "« Demandez et l'on vous donnera, cherchez et vous trouverez… »",
          auth: 'Mt 7, 7-11',
          color: 'var(--c-neutral-100)',
          accent: 'var(--c-secondary)',
          ic: 'book' as const,
        },
      ].map((c, i) => {
        const Ic = I[c.ic]
        return (
          <div
            key={i}
            style={{
              flex: '0 0 220px',
              padding: 14,
              borderRadius: 'var(--r-3)',
              background: c.color,
              border: '1px solid var(--c-border)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: 0.12, color: c.accent }}>
                {c.tag}
              </span>
              <Ic size={18} color={c.accent} />
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 16,
                fontWeight: 500,
                lineHeight: 1.2,
              }}
            >
              {c.t}
            </div>
            <p
              style={{
                fontSize: 12.5,
                color: 'var(--c-text-secondary)',
                marginTop: 6,
                lineHeight: 1.4,
              }}
            >
              {c.body}
            </p>
            <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 8 }}>
              — {c.auth}
            </div>
          </div>
        )
      })}
    </div>
  </div>
)

const FeedCard = ({
  type = 'Annonce',
  titre,
  paroisse,
  color,
  time,
  img,
  reacts,
  comm,
  prelude,
}: {
  type?: string
  titre: string
  paroisse: string
  color: string
  time: string
  img?: string
  reacts: number
  comm: number
  prelude?: string
}) => (
  <div className="card" style={{ padding: 14, marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
      <span
        className="badge"
        style={{
          background: `color-mix(in srgb, ${color} 14%, transparent)`,
          color,
          padding: '3px 8px',
          borderRadius: 'var(--r-1)',
        }}
      >
        {type}
      </span>
      <span className="dot" style={{ background: color, width: 6, height: 6 }} />
      <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{paroisse}</span>
      <span style={{ flex: 1 }} />
      <span style={{ fontSize: 11.5, color: 'var(--c-text-faint)' }}>{time}</span>
    </div>
    {img && <ImgPlaceholder height={132} label={img} accent={color} />}
    <div
      style={{
        fontFamily: 'var(--ff-display)',
        fontSize: 18,
        fontWeight: 500,
        marginTop: img ? 12 : 0,
        lineHeight: 1.25,
      }}
    >
      {titre}
    </div>
    {prelude && (
      <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 6, lineHeight: 1.45 }}>
        {prelude}
      </p>
    )}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        marginTop: 12,
        fontSize: 12,
        color: 'var(--c-text-muted)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <I.heart size={14} /> {reacts}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <ChatBubble size={14} /> {comm}
      </div>
      <span style={{ flex: 1 }} />
      <I.share size={14} />
    </div>
  </div>
)

export const ScreenAccueil = () => (
  <Frame>
    <StatusBar />
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 16px 4px',
      }}
    >
      <Wordmark />
      <div style={{ display: 'flex', gap: 6 }}>
        <button
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <I.search size={18} color="var(--c-text-secondary)" />
        </button>
      </div>
    </div>
    <ParishBar active="bethleem" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <HomeHero />
      <TodayStrip />

      <SectionHead
        right={<span style={{ fontSize: 12, color: 'var(--c-secondary)' }}>Voir tout</span>}
      >
        Vie de la paroisse
      </SectionHead>
      <div style={{ padding: '0 16px 6px' }}>
        <div className="card" style={{ padding: 14, display: 'flex', gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'var(--c-rose-soft)',
              color: 'var(--c-rouge)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.heart size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13.5, fontWeight: 600 }}>Mariage de Léa et Thomas</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 2 }}>
              Bethléem · samedi dernier
            </div>
          </div>
        </div>
      </div>

      <SectionHead
        right={<span style={{ fontSize: 12, color: 'var(--c-secondary)' }}>Filtrer</span>}
      >
        Annonces récentes
      </SectionHead>
      <div style={{ padding: '0 16px' }}>
        <FeedCard
          type="Annonce"
          color="var(--p-bethleem)"
          paroisse="Bethléem"
          time="il y a 2 h"
          titre="Veillée d'adoration mensuelle"
          prelude="Vendredi prochain à 20 h 30. Venez confier vos intentions devant le Saint-Sacrement, dans le calme et la prière."
          img="adoration · bougies"
          reacts={24}
          comm={3}
        />
        <FeedCard
          type="Événement"
          color="var(--p-nde)"
          paroisse="NDE"
          time="hier"
          titre="Fête de la Toussaint — messe à 10 h"
          prelude="Cette année, célébration suivie d'un repas partagé à la salle paroissiale."
          reacts={41}
          comm={8}
        />
        <FeedCard
          type="Homélie"
          color="var(--p-stpierre)"
          paroisse="St-Pierre"
          time="il y a 3 j"
          titre="« Demandez, et l'on vous donnera »"
          prelude="Père Olivier · 8 min · audio disponible."
          reacts={67}
          comm={12}
        />
      </div>

      <SectionHead>Explorer</SectionHead>
      <div
        style={{
          padding: '0 16px 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 8,
        }}
      >
        {[
          { t: 'Prier', ic: 'candle' as const, col: 'var(--c-violet-soft)', fg: 'var(--c-violet)' },
          {
            t: 'Communauté',
            ic: 'people' as const,
            col: 'var(--c-neutral-100)',
            fg: 'var(--c-secondary)',
          },
          {
            t: 'Démarches',
            ic: 'door' as const,
            col: 'var(--c-diocese-orange-soft)',
            fg: 'var(--c-diocese-orange)',
          },
        ].map((c) => {
          const Ic = I[c.ic]
          return (
            <div
              key={c.t}
              style={{
                padding: 14,
                borderRadius: 'var(--r-3)',
                background: c.col,
                border: '1px solid var(--c-border)',
                minHeight: 96,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <Ic size={22} color={c.fg} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: c.fg }}>{c.t}</div>
                <ChevRight size={14} color={c.fg} style={{ marginTop: 4 }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /annonces — feed dédié
// ─────────────────────────────────────────────────────────────
export const ScreenAnnonces = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Annonces"
      subtitle="Tous les contenus de l'ensemble"
      action={
        <button style={{ background: 'transparent', border: 'none', padding: 6 }}>
          <I.filter size={20} />
        </button>
      }
    />
    <ParishBar active="toutes" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ display: 'flex', gap: 6, padding: '10px 16px 6px' }}>
        <span
          className="pill"
          style={{
            background: 'var(--c-secondary)',
            color: '#fff',
            borderColor: 'var(--c-secondary)',
          }}
        >
          Récentes
        </span>
        <span className="pill">Toutes</span>
        <span className="pill">Cette semaine</span>
      </div>
      <div style={{ padding: '0 16px' }}>
        <FeedCard
          type="Annonce"
          color="var(--p-bethleem)"
          paroisse="Bethléem"
          time="il y a 2 h"
          titre="Veillée d'adoration mensuelle"
          prelude="Vendredi prochain à 20 h 30 dans l'église."
          img="adoration · bougies"
          reacts={24}
          comm={3}
        />
        <FeedCard
          type="Annonce"
          color="var(--p-nde)"
          paroisse="NDE"
          time="hier"
          titre="Pèlerinage diocésain à Lourdes — inscriptions"
          prelude="Du 12 au 17 août. Réunion d'information le 5 juin à la salle paroissiale."
          reacts={31}
          comm={5}
        />
        <FeedCard
          type="Événement"
          color="var(--p-caissargues)"
          paroisse="Caissargues"
          time="hier"
          titre="Kermesse paroissiale dimanche"
          prelude="Stands, restauration, tombola. Bénéfices pour la rénovation des cloches."
          img="kermesse 2024 · stand"
          reacts={56}
          comm={14}
        />
        <FeedCard
          type="Annonce"
          color="var(--p-stcesaire)"
          paroisse="St-Césaire"
          time="il y a 2 j"
          titre="Reprise du catéchisme — mercredi 14 h"
          prelude="Inscriptions encore possibles pour les enfants du CE1 au CM2."
          reacts={18}
          comm={2}
        />
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /annonces/[slug] — détail
// ─────────────────────────────────────────────────────────────
export const ScreenAnnonceDetail = () => (
  <Frame>
    <StatusBar />
    <AppBar title="" subtitle="" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '0 16px 4px' }}>
        <ImgPlaceholder
          height={200}
          label="veillée · adoration"
          accent="var(--p-bethleem)"
          radius="var(--r-4)"
        />
      </div>
      <div style={{ padding: '14px 20px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
          <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
            Bethléem · 14 mai · Annonce
          </span>
        </div>
        <Display size={24}>Veillée d'adoration mensuelle</Display>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
          <Avatar name="Père Olivier" size={28} color="var(--c-secondary)" />
          <div style={{ fontSize: 12.5 }}>
            <span style={{ fontWeight: 600 }}>Père Olivier</span>
            <span style={{ color: 'var(--c-text-muted)' }}> · curé</span>
          </div>
        </div>
      </div>

      <div
        style={{ padding: '20px 20px 0', fontSize: 15, lineHeight: 1.6, color: 'var(--c-text)' }}
      >
        <p>Chers paroissiens, chères paroissiennes,</p>
        <p style={{ marginTop: 12 }}>
          Vendredi prochain, le <strong>17 mai à 20 h 30</strong>, nous nous retrouverons dans
          l'église pour notre veillée mensuelle d'adoration eucharistique.
        </p>
        <p style={{ marginTop: 12 }}>
          Venez confier vos intentions devant le Saint-Sacrement exposé, dans le calme et la prière.
          Plusieurs prêtres seront disponibles pour le sacrement de réconciliation.
        </p>
        <blockquote
          style={{
            margin: '16px 0',
            padding: '12px 16px',
            borderLeft: '3px solid var(--p-bethleem)',
            background: 'var(--c-neutral-100)',
            borderRadius: 'var(--r-2)',
            fontStyle: 'italic',
            color: 'var(--c-text-secondary)',
            fontSize: 14,
          }}
        >
          « Demeurez en moi, et moi en vous. » — Jn 15, 4
        </blockquote>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        <div className="micro" style={{ marginBottom: 10 }}>
          Réactions
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[
            { e: '🕊️', n: 18, active: true },
            { e: '🙏', n: 24 },
            { e: '❤️', n: 6 },
            { e: '✝️', n: 3 },
          ].map((r) => (
            <button
              key={r.e}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 'var(--r-pill)',
                background: r.active ? 'rgba(122,158,126,0.16)' : 'var(--c-surface)',
                border: r.active ? '1.5px solid var(--c-secondary)' : '1px solid var(--c-border)',
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              <span style={{ fontSize: 16 }}>{r.e}</span>
              <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>{r.n}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        <div className="micro" style={{ marginBottom: 10 }}>
          Commentaires · 3
        </div>
        {[
          { n: 'Marie R.', t: 'il y a 1 h', m: 'Merci Père, on vient avec les enfants 🕊️' },
          { n: 'Pierre L.', t: 'il y a 30 min', m: 'Y aura-t-il un temps de chants ?' },
        ].map((c) => (
          <div key={c.n} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
            <Avatar name={c.n} size={32} />
            <div
              style={{
                flex: 1,
                background: 'var(--c-neutral-100)',
                borderRadius: 'var(--r-3)',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{c.n}</span>
                <span style={{ fontSize: 11, color: 'var(--c-text-faint)' }}>{c.t}</span>
              </div>
              <div style={{ fontSize: 13.5, marginTop: 4 }}>{c.m}</div>
            </div>
          </div>
        ))}
        <div
          style={{
            display: 'flex',
            gap: 8,
            marginTop: 8,
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-3)',
            padding: '6px 6px 6px 12px',
            background: 'var(--c-surface)',
          }}
        >
          <input
            placeholder="Ajouter un commentaire…"
            style={{
              flex: 1,
              border: 'none',
              outline: 'none',
              fontSize: 14,
              fontFamily: 'inherit',
              color: 'var(--c-text)',
              background: 'transparent',
            }}
          />
          <button
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              border: 'none',
              background: 'var(--c-secondary)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.send size={16} />
          </button>
        </div>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /vie-paroisse
// ─────────────────────────────────────────────────────────────
export const ScreenVieParoisse = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Vie de la paroisse" />
    <ParishBar active="toutes" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '10px 16px 4px',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        <span
          className="pill"
          style={{
            background: 'var(--c-secondary)',
            color: '#fff',
            borderColor: 'var(--c-secondary)',
          }}
        >
          Toutes
        </span>
        <span className="pill">
          <I.heart size={12} /> Mariages
        </span>
        <span className="pill">
          <I.water size={12} /> Baptêmes
        </span>
        <span className="pill">
          <I.cross size={12} /> Décès
        </span>
      </div>
      <SectionHead>Cette semaine</SectionHead>
      <div style={{ padding: '0 16px' }}>
        {[
          {
            t: 'Mariage',
            i: 'heart' as const,
            col: 'var(--c-rose-soft)',
            fg: 'var(--c-rouge)',
            n: 'Léa & Thomas D.',
            d: 'samedi 11 mai · NDE',
          },
          {
            t: 'Baptême',
            i: 'water' as const,
            col: 'var(--c-bleu-soft)',
            fg: 'var(--c-bleu)',
            n: 'Lucas R.',
            d: 'dimanche 12 mai · Bethléem',
          },
          {
            t: 'Décès',
            i: 'cross' as const,
            col: 'var(--c-neutral-100)',
            fg: 'var(--c-text-secondary)',
            n: 'Antoine V.',
            d: 'obsèques mardi · St-Pierre',
          },
          {
            t: 'Baptême',
            i: 'water' as const,
            col: 'var(--c-bleu-soft)',
            fg: 'var(--c-bleu)',
            n: 'Inès L.',
            d: 'dimanche · Caissargues',
          },
        ].map((v, i) => {
          const Ic = I[v.i]
          return (
            <div
              key={i}
              className="card"
              style={{
                display: 'flex',
                gap: 12,
                padding: 14,
                marginBottom: 8,
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: v.col,
                  color: v.fg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Ic size={20} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="micro" style={{ color: v.fg }}>
                  {v.t}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 16,
                    fontWeight: 500,
                    marginTop: 2,
                  }}
                >
                  {v.n}
                </div>
                <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{v.d}</div>
              </div>
            </div>
          )
        })}
      </div>
      <SectionHead>Mai 2026</SectionHead>
      <div style={{ padding: '0 16px 24px' }}>
        <div
          className="card"
          style={{ display: 'flex', gap: 12, padding: 14, alignItems: 'center' }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              background: 'var(--c-rose-soft)',
              color: 'var(--c-rouge)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.heart size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <div className="micro" style={{ color: 'var(--c-rouge)' }}>
              Mariage
            </div>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
              Marie D. & Pierre
            </div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>4 mai · NDE</div>
          </div>
        </div>
      </div>
    </div>
    <Navbar active="home" />
  </Frame>
)
