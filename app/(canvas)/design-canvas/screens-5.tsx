'use client'

import type { ReactNode } from 'react'
import {
  I,
  ChevLeft,
  ChevRight,
  ChevDown,
  ArrRight,
  MapPin,
  Avatar,
  Display,
  SectionHead,
  StatusBar,
  AppBar,
  Frame,
  Navbar,
} from './shared'

// ─────────────────────────────────────────────────────────────
// /demarches — hub
// ─────────────────────────────────────────────────────────────

interface DemarcheCardProps {
  titre: string
  sous: string
  ic: keyof typeof I
  bg: string
  fg: string
  audience: string
  urgent?: boolean
}

const DemarcheCard = ({ titre, sous, ic, bg, fg, audience, urgent }: DemarcheCardProps) => {
  const Ic = I[ic]
  return (
    <div
      style={{
        padding: 14,
        borderRadius: 'var(--r-3)',
        background: bg,
        border: '1px solid var(--c-border)',
        display: 'flex',
        gap: 12,
        alignItems: 'flex-start',
        position: 'relative',
      }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 'var(--r-3)',
          background: '#fff',
          color: fg,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          border: `1px solid color-mix(in srgb, ${fg} 20%, transparent)`,
        }}
      >
        <Ic size={22} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
            {titre}
          </div>
          {urgent && (
            <span className="badge" style={{ background: 'var(--c-urgent)', color: '#fff' }}>
              Urgent
            </span>
          )}
        </div>
        <div
          style={{ fontSize: 12.5, color: 'var(--c-text-muted)', marginTop: 3, lineHeight: 1.4 }}
        >
          {sous}
        </div>
        <div
          style={{
            fontSize: 10.5,
            color: fg,
            marginTop: 6,
            fontWeight: 500,
            textTransform: 'uppercase',
            letterSpacing: 0.08,
          }}
        >
          {audience}
        </div>
      </div>
      <ChevRight size={16} color="var(--c-text-faint)" style={{ alignSelf: 'center' }} />
    </div>
  )
}

export const ScreenDemarches = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Démarches" subtitle="Tout commence ici" back={false} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '4px 20px 0' }}>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', lineHeight: 1.55, margin: 0 }}>
          Baptême, mariage, obsèques, première fois… Voici comment t'orienter.
        </p>
        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 'var(--r-3)',
            background: 'var(--c-neutral-100)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
            Pour quelle paroisse&nbsp;?
          </span>
          <span style={{ flex: 1 }} />
          <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
          <span style={{ fontSize: 13, fontWeight: 500 }}>Bethléem</span>
          <ChevDown size={14} color="var(--c-text-muted)" />
        </div>
      </div>

      <SectionHead>Sacrements</SectionHead>
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <DemarcheCard
          titre="Baptême"
          ic="water"
          bg="var(--c-bleu-soft)"
          fg="var(--c-bleu)"
          sous="Pour un bébé, un enfant ou un adulte."
          audience="Tous âges"
        />
        <DemarcheCard
          titre="Première communion"
          ic="bread"
          bg="var(--c-or-soft)"
          fg="var(--c-or)"
          sous="L'enfant après deux années de catéchisme."
          audience="CE2 — CM2"
        />
        <DemarcheCard
          titre="Confirmation"
          ic="flame"
          bg="var(--c-rouge-soft)"
          fg="var(--c-rouge)"
          sous="Reçue par les jeunes et adultes."
          audience="Ados & adultes"
        />
        <DemarcheCard
          titre="Mariage"
          ic="rings"
          bg="var(--c-rose-soft)"
          fg="var(--c-rouge)"
          sous="Préparation 12 mois avant la date."
          audience="Couples"
        />
        <DemarcheCard
          titre="Confession"
          ic="cross"
          bg="var(--c-violet-soft)"
          fg="var(--c-violet)"
          sous="Aussi appelée réconciliation."
          audience="À tout moment"
        />
      </div>

      <SectionHead>Accueil</SectionHead>
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <DemarcheCard
          titre="Première fois à la paroisse"
          ic="door"
          bg="#E8F1E5"
          fg="var(--c-secondary)"
          sous="Tu n'es jamais venu ? Voici comment commencer."
          audience="Tous bienvenus"
        />
        <DemarcheCard
          titre="Premières messes catholiques"
          ic="book"
          bg="var(--c-neutral-100)"
          fg="var(--c-secondary)"
          sous="Comprendre la messe pas à pas."
          audience="Initiation"
        />
      </div>

      <SectionHead>Situations particulières</SectionHead>
      <div style={{ padding: '0 16px 24px', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <DemarcheCard
          titre="Obsèques"
          ic="candle"
          bg="var(--c-rouge-soft)"
          fg="var(--c-urgent)"
          sous="Décès d'un proche. Contact 24h/24."
          audience="Famille endeuillée"
          urgent
        />
      </div>

      <div style={{ padding: '0 16px 24px' }}>
        <div
          className="card"
          style={{
            padding: 14,
            background: 'var(--c-neutral-100)',
            border: 'none',
            textAlign: 'center',
          }}
        >
          <I.info size={20} color="var(--c-secondary)" />
          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>
            Tu ne trouves pas ta démarche ?
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)', marginTop: 4 }}>
            Contacte directement la paroisse, on te répond.
          </div>
          <button
            className="btn btn-secondary"
            style={{
              marginTop: 12,
              padding: '8px 18px',
              minHeight: 0,
              fontSize: 13,
              background: 'var(--c-surface)',
            }}
          >
            <I.mail size={14} /> Écrire à la paroisse
          </button>
        </div>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /demarches/[slug] — détail (baptême)
// ─────────────────────────────────────────────────────────────

export const ScreenDemarcheDetail = () => (
  <Frame>
    <StatusBar />
    <AppBar title="" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '0 20px' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 'var(--r-3)',
            background: 'var(--c-bleu-soft)',
            color: 'var(--c-bleu)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <I.water size={32} />
        </div>
        <Display size={28} style={{ marginTop: 12 }}>
          Baptême
        </Display>
        <p style={{ fontSize: 14, color: 'var(--c-text-muted)', marginTop: 6 }}>
          Pour un bébé, un enfant ou un adulte. La porte d'entrée dans la vie chrétienne.
        </p>

        <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
          <div>
            <div className="micro">Délai typique</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>3 à 6 mois</div>
          </div>
          <div>
            <div className="micro">Offrande</div>
            <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>Libre</div>
          </div>
        </div>

        <SectionHead>Les étapes</SectionHead>
      </div>

      <div style={{ padding: '0 20px' }}>
        {[
          { n: 1, t: 'Prendre contact', d: 'Téléphone ou email à la paroisse.' },
          {
            n: 2,
            t: 'Premier rendez-vous',
            d: 'Avec le prêtre ou le diacre, pour faire connaissance et présenter la démarche.',
          },
          {
            n: 3,
            t: 'Préparation',
            d: '2 à 4 rencontres en groupe pour les parents, espacées sur quelques mois.',
          },
          {
            n: 4,
            t: 'Célébration',
            d: "Dimanche, dans la paroisse, lors d'une messe ou d'une célébration dédiée.",
          },
        ].map((s, i, a) => (
          <div
            key={s.n}
            style={{
              display: 'flex',
              gap: 12,
              position: 'relative',
              paddingBottom: i < a.length - 1 ? 18 : 0,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--ff-display)',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                {s.n}
              </div>
              {i < a.length - 1 && (
                <div
                  style={{ width: 2, flex: 1, background: 'var(--c-neutral-200)', marginTop: 4 }}
                />
              )}
            </div>
            <div style={{ flex: 1, paddingTop: 4 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{s.t}</div>
              <div
                style={{
                  fontSize: 12.5,
                  color: 'var(--c-text-muted)',
                  marginTop: 3,
                  lineHeight: 1.4,
                }}
              >
                {s.d}
              </div>
            </div>
          </div>
        ))}
      </div>

      <SectionHead>Documents à préparer</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {[
            "Acte de naissance de l'enfant",
            'Livret de famille (si parents mariés)',
            'Coordonnées du parrain et de la marraine',
          ].map((d, i, a) => (
            <div
              key={d}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 14px',
                borderBottom: i < a.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
              }}
            >
              <I.check size={16} color="var(--c-secondary)" />
              <span style={{ fontSize: 13.5 }}>{d}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ padding: '20px 16px 24px' }}>
        <div
          className="card"
          style={{ padding: 14, background: 'var(--c-bleu-soft)', border: 'none' }}
        >
          <div className="micro" style={{ color: 'var(--c-bleu)' }}>
            Contacter Bethléem
          </div>
          <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" style={{ flex: 1, background: 'var(--c-bleu)' }}>
              <I.mail size={14} /> Email
            </button>
            <button
              className="btn btn-secondary"
              style={{
                flex: 1,
                background: 'var(--c-surface)',
                borderColor: 'var(--c-bleu)',
                color: 'var(--c-bleu)',
              }}
            >
              <I.phone size={14} /> Téléphone
            </button>
          </div>
        </div>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /veille-obseques — URGENT
// ─────────────────────────────────────────────────────────────

export const ScreenVeilleObseques = () => (
  <Frame>
    <StatusBar />
    <AppBar title="" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div
        style={{
          margin: '0 16px',
          padding: '24px 20px',
          borderRadius: 'var(--r-5)',
          background: 'linear-gradient(170deg, var(--c-rouge-soft) 0%, var(--c-surface) 100%)',
          border: '1px solid color-mix(in srgb, var(--c-urgent) 20%, transparent)',
        }}
      >
        <div className="micro" style={{ color: 'var(--c-urgent)' }}>
          En cas de décès
        </div>
        <Display size={26} style={{ marginTop: 6 }}>
          Veille obsèques
          <br />
          24 h / 24, 7 j / 7
        </Display>
        <p
          style={{
            fontSize: 13.5,
            color: 'var(--c-text-secondary)',
            marginTop: 12,
            lineHeight: 1.55,
          }}
        >
          Un prêtre est joignable à tout moment pour t'accompagner. N'hésite pas à appeler, même la
          nuit.
        </p>

        <a href="tel:0608938107" style={{ textDecoration: 'none' }}>
          <button
            className="btn btn-urgent btn-block"
            style={{
              marginTop: 20,
              padding: '18px 16px',
              fontSize: 18,
              fontFamily: 'var(--ff-mono)',
              fontWeight: 600,
              letterSpacing: 0.3,
              boxShadow: '0 8px 24px rgba(184,59,59,0.3)',
            }}
          >
            <I.phone size={22} /> 06 08 93 81 07
          </button>
        </a>
        <div
          style={{
            marginTop: 10,
            textAlign: 'center',
            fontSize: 11.5,
            color: 'var(--c-text-muted)',
          }}
        >
          Tap pour appeler · Permanence diocésaine
        </div>
      </div>

      <SectionHead>Démarches immédiates</SectionHead>
      <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {[
          {
            t: 'Déclarer le décès',
            d: 'À la mairie du lieu sous 24 h.',
            ic: 'info' as keyof typeof I,
          },
          {
            t: 'Pompes funèbres',
            d: 'Tu choisis librement. Nous accompagnons la cérémonie religieuse.',
            ic: 'briefcase' as keyof typeof I,
          },
          {
            t: 'Préparer la célébration',
            d: "Choix des textes, musiques, témoignages. On t'aide.",
            ic: 'candle' as keyof typeof I,
          },
        ].map((s, i) => {
          const Ic = I[s.ic]
          return (
            <div key={i} className="card" style={{ padding: 14, display: 'flex', gap: 12 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-rouge-soft)',
                  color: 'var(--c-urgent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Ic size={18} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{s.t}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginTop: 3 }}>
                  {s.d}
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div style={{ padding: '16px 16px 24px' }}>
        <button className="btn btn-secondary btn-block">
          <I.book size={16} /> Voir la démarche complète
        </button>
      </div>
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /equipe — trombinoscope
// ─────────────────────────────────────────────────────────────

interface PersonCardProps {
  n: string
  fn: string
  col: string
  paroisse: string
  taille?: 'm' | 'l'
}

const PersonCard = ({ n, fn, col, paroisse, taille = 'm' }: PersonCardProps) => (
  <div
    style={{
      padding: 12,
      borderRadius: 'var(--r-3)',
      background: 'var(--c-surface)',
      border: '1px solid var(--c-border)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 8,
      textAlign: 'center',
    }}
  >
    <Avatar name={n} size={taille === 'l' ? 64 : 56} color={col} />
    <div>
      <div
        style={{ fontFamily: 'var(--ff-display)', fontSize: 14, fontWeight: 500, lineHeight: 1.2 }}
      >
        {n}
      </div>
      <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>{fn}</div>
      <div
        style={{
          fontSize: 10,
          color: col,
          marginTop: 4,
          fontWeight: 600,
          textTransform: 'uppercase',
          letterSpacing: 0.06,
        }}
      >
        {paroisse}
      </div>
    </div>
  </div>
)

export const ScreenEquipe = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="L'équipe"
      subtitle="Ensemble pastoral"
      back={false}
      action={<I.filter size={20} />}
    />
    <div style={{ padding: '8px 16px 0' }}>
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', scrollbarWidth: 'none' }}>
        {['Toutes', 'Prêtres', 'Diacres', 'Religieux', 'EAP', 'Laïcs'].map((c, i) => (
          <span
            key={c}
            className="pill"
            style={
              i === 0
                ? {
                    background: 'var(--c-secondary)',
                    color: '#fff',
                    borderColor: 'var(--c-secondary)',
                  }
                : {}
            }
          >
            {c}
          </span>
        ))}
      </div>
    </div>
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <SectionHead>Curé doyen</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div
          className="card"
          style={{ padding: 16, display: 'flex', gap: 14, alignItems: 'center' }}
        >
          <Avatar name="Olivier Dumas" size={72} color="var(--c-secondary)" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 18, fontWeight: 500 }}>
              Père Olivier Dumas
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)' }}>
              Curé de l'ensemble pastoral
            </div>
            <div style={{ display: 'flex', gap: 4, marginTop: 8, flexWrap: 'wrap' }}>
              {['Bethléem', 'NDE', 'Caissargues', 'St-Pierre', 'St-Césaire'].map((p) => (
                <span key={p} className="pill" style={{ fontSize: 9.5, padding: '2px 6px' }}>
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <SectionHead>Prêtres</SectionHead>
      <div style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <PersonCard n="Père Marc" fn="Vicaire" col="var(--p-nde)" paroisse="NDE · St-Césaire" />
        <PersonCard n="Père Jean" fn="Prêtre" col="var(--p-stpierre)" paroisse="St-Pierre" />
      </div>

      <SectionHead>EAP — Équipe d'Animation Pastorale</SectionHead>
      <div
        style={{
          padding: '0 16px 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
        }}
      >
        <PersonCard n="Catherine M." fn="Liturgie" col="var(--p-bethleem)" paroisse="Bethléem" />
        <PersonCard n="Thomas L." fn="Jeunesse" col="var(--p-nde)" paroisse="NDE" />
        <PersonCard n="Sarah B." fn="Caté" col="var(--p-caissargues)" paroisse="Caissargues" />
        <PersonCard n="Pierre V." fn="Bénévolat" col="var(--p-stpierre)" paroisse="St-Pierre" />
        <PersonCard n="Hélène D." fn="Accueil" col="var(--p-stcesaire)" paroisse="St-Césaire" />
        <PersonCard n="Lucas R." fn="Comm." col="var(--c-secondary)" paroisse="Transverse" />
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /equipe/[slug] — profil public
// ─────────────────────────────────────────────────────────────

export const ScreenEquipeProfil = () => (
  <Frame>
    <StatusBar />
    <AppBar title="" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '0 20px', textAlign: 'center', marginTop: 10 }}>
        <Avatar name="Olivier Dumas" size={120} color="var(--c-secondary)" />
        <Display size={26} style={{ marginTop: 14 }}>
          Père Olivier Dumas
        </Display>
        <div style={{ fontSize: 13, color: 'var(--c-text-muted)', marginTop: 6 }}>
          Curé de l'ensemble pastoral · ordonné en 2009
        </div>
        <div
          style={{
            marginTop: 12,
            display: 'flex',
            gap: 6,
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          {[
            { p: 'Bethléem', c: 'var(--p-bethleem)' },
            { p: 'NDE', c: 'var(--p-nde)' },
            { p: 'Caissargues', c: 'var(--p-caissargues)' },
            { p: 'St-Pierre', c: 'var(--p-stpierre)' },
            { p: 'St-Césaire', c: 'var(--p-stcesaire)' },
          ].map((p) => (
            <span key={p.p} className="pill" style={{ fontSize: 11, padding: '3px 8px' }}>
              <span className="dot" style={{ background: p.c, width: 6, height: 6 }} />
              {p.p}
            </span>
          ))}
        </div>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        <div className="micro">À propos</div>
        <p
          style={{
            fontSize: 14.5,
            lineHeight: 1.65,
            marginTop: 8,
            color: 'var(--c-text)',
            fontFamily: 'var(--ff-display)',
          }}
        >
          Curé de l'ensemble paroissial depuis 2021. Originaire d'Alès, passionné par la liturgie et
          la pastorale des jeunes. « Tout ce que tu fais, fais-le pour la gloire de Dieu. »
        </p>
      </div>

      <div style={{ padding: '20px 16px 0' }}>
        <div className="card" style={{ padding: 14 }}>
          <div className="micro">Missions</div>
          <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {['Préparation au mariage', 'Aumônerie lycée', 'Conseil pastoral'].map((m) => (
              <div key={m} style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                <I.check size={14} color="var(--c-secondary)" /> {m}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 16px 24px' }}>
        <button className="btn btn-primary btn-block">
          <I.mail size={16} /> Écrire via la paroisse
        </button>
        <p
          style={{ fontSize: 11, color: 'var(--c-text-faint)', marginTop: 8, textAlign: 'center' }}
        >
          Email générique — pas de coordonnées personnelles.
        </p>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /dons — page dons
// ─────────────────────────────────────────────────────────────

interface DonCardProps {
  titre: string
  sous: string
  ic: keyof typeof I
  col: string
  deduc?: boolean
}

const DonCard = ({ titre, sous, ic, col, deduc }: DonCardProps) => {
  const Ic = I[ic]
  return (
    <div
      className="card"
      style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 150 }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
          }}
        >
          <Ic size={20} />
        </div>
        {deduc && (
          <span className="badge" style={{ background: '#E3F0DC', color: '#37703A' }}>
            66% déductible
          </span>
        )}
      </div>
      <div>
        <div
          style={{
            fontFamily: 'var(--ff-display)',
            fontSize: 15.5,
            fontWeight: 500,
            lineHeight: 1.25,
          }}
        >
          {titre}
        </div>
        <div
          style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 4, lineHeight: 1.4 }}
        >
          {sous}
        </div>
      </div>
      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 12,
          color: col,
          fontWeight: 600,
        }}
      >
        Faire un don <ArrRight size={14} />
      </div>
    </div>
  )
}

export const ScreenDons = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Faire un don" back={false} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '4px 20px 0' }}>
        <p style={{ fontSize: 14, color: 'var(--c-text-secondary)', lineHeight: 1.55 }}>
          Soutiens la vie de l'Église à Nîmes Sud-Ouest. Chaque don, petit ou grand, fait grandir
          nos paroisses.
        </p>
      </div>

      <SectionHead>Comment soutenir</SectionHead>
      <div style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <DonCard
          titre="Denier de l'Église"
          sous="Soutien régulier des prêtres et de la mission diocésaine."
          ic="heart"
          col="var(--c-rouge)"
          deduc
        />
        <DonCard
          titre="Quête en ligne"
          sous="Pour les paroisses, en remplacement de l'enveloppe."
          ic="candle"
          col="var(--c-or)"
        />
        <DonCard
          titre="Mission paroissiale"
          sous="Projets concrets : rénovation, jeunesse, solidarité."
          ic="handHeart"
          col="var(--c-secondary)"
          deduc
        />
        <DonCard
          titre="Urgence caritative"
          sous="Secours d'urgence pour les plus fragiles."
          ic="warning"
          col="var(--c-urgent)"
          deduc
        />
        <DonCard
          titre="Soutien aux prêtres"
          sous="Pour la formation et la vie des prêtres."
          ic="cross"
          col="var(--c-violet)"
        />
        <DonCard
          titre="Legs & donations"
          sous="Inscrire l'Église dans son testament."
          ic="book"
          col="var(--c-bleu)"
          deduc
        />
      </div>

      <SectionHead>Missions en cours</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span className="dot" style={{ background: 'var(--p-caissargues)' }} />
            <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>Caissargues</span>
          </div>
          <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>
            Rénovation des cloches
          </div>
          <div
            style={{
              marginTop: 10,
              position: 'relative',
              height: 6,
              borderRadius: 3,
              background: 'var(--c-neutral-200)',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                height: '100%',
                width: '68%',
                borderRadius: 3,
                background: 'var(--c-secondary)',
              }}
            />
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 8,
              fontSize: 12,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <span style={{ fontWeight: 600 }}>13 600 € collectés</span>
            <span style={{ color: 'var(--c-text-muted)' }}>sur 20 000 €</span>
          </div>
        </div>
      </div>

      <div style={{ padding: '16px 16px 24px' }}>
        <p
          style={{
            fontSize: 11,
            color: 'var(--c-text-faint)',
            textAlign: 'center',
            lineHeight: 1.5,
          }}
        >
          Paiement sécurisé via <span className="mono">donnons-gard-catholique.fr</span>
          <br />
          Aucun tracking individuel. Reçu fiscal envoyé sous 48 h.
        </p>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /paroisses/[slug] — SEO page (Bethléem)
// ─────────────────────────────────────────────────────────────

export const ScreenParoisse = () => (
  <Frame>
    <StatusBar />
    <div style={{ position: 'absolute', top: 38, left: 12, zIndex: 20 }}>
      <button
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(20px)',
          border: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChevLeft size={20} />
      </button>
    </div>
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div
        style={{
          height: 200,
          position: 'relative',
          background: `linear-gradient(180deg, color-mix(in srgb, var(--p-bethleem) 30%, transparent) 0%, transparent 60%),
          repeating-linear-gradient(45deg, var(--p-bethleem), var(--p-bethleem) 12px, color-mix(in srgb, var(--p-bethleem) 80%, #fff) 12px, color-mix(in srgb, var(--p-bethleem) 80%, #fff) 24px)`,
          display: 'flex',
          alignItems: 'flex-end',
          padding: '20px',
        }}
      >
        <div style={{ color: '#fff' }}>
          <span
            className="pill"
            style={{
              background: 'rgba(255,255,255,0.85)',
              color: 'var(--p-bethleem)',
              borderColor: 'transparent',
              fontWeight: 600,
            }}
          >
            <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
            Bethléem
          </span>
          <Display size={28} color="#fff" style={{ marginTop: 10 }}>
            Paroisse Bethléem
          </Display>
          <div style={{ fontSize: 12.5, marginTop: 4, opacity: 0.9 }}>
            <MapPin size={12} style={{ verticalAlign: -2 }} /> Route d'Arles · Nîmes ouest
          </div>
        </div>
      </div>

      <div style={{ padding: '20px 16px 0' }}>
        <div
          className="card"
          style={{
            padding: 14,
            background: 'linear-gradient(160deg, #FDF1E6 0%, var(--c-surface) 80%)',
            borderColor: 'rgba(197,138,61,0.25)',
          }}
        >
          <div className="micro">Prochaine messe</div>
          <Display size={22} style={{ marginTop: 4 }}>
            Dim. 17 mai · 10 h 30
          </Display>
          <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--c-text-muted)' }}>
            dans 2 jours · Pentecôte
          </div>
        </div>
      </div>

      <SectionHead>Horaires des messes</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {(
            [
              ['Dimanche', '10 h 30'],
              ['Mercredi', '18 h 30'],
              ['Vendredi', '07 h 00'],
              ['Premier samedi du mois', '18 h 00 (anticipée)'],
            ] as Array<[string, string]>
          ).map(([d, h], i, a) => (
            <div
              key={d}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '12px 14px',
                borderBottom: i < a.length - 1 ? '0.5px solid var(--c-divider)' : 'none',
                fontSize: 13.5,
              }}
            >
              <span>{d}</span>
              <span style={{ fontFamily: 'var(--ff-mono)', fontWeight: 500 }}>{h}</span>
            </div>
          ))}
        </div>
      </div>

      <SectionHead>Contact</SectionHead>
      <div style={{ padding: '0 16px 24px' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '14px',
              borderBottom: '0.5px solid var(--c-divider)',
            }}
          >
            <I.phone size={18} color="var(--c-secondary)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Téléphone</div>
              <div style={{ fontFamily: 'var(--ff-mono)', fontSize: 14, fontWeight: 500 }}>
                04 66 28 12 45
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px' }}>
            <I.mail size={18} color="var(--c-secondary)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>Email</div>
              <div style={{ fontSize: 13.5 }}>contact@bethleem-nimes.fr</div>
            </div>
          </div>
        </div>

        <button className="btn btn-secondary btn-block" style={{ marginTop: 12 }}>
          <I.download size={16} /> Feuille paroissiale · semaine 20
        </button>
      </div>
    </div>
    <Navbar active="home" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /recherche
// ─────────────────────────────────────────────────────────────

const recherchResults: Array<{ type: string; col: string; t: ReactNode; p: string }> = [
  {
    type: 'Démarche',
    col: 'var(--c-bleu)',
    t: <>« Baptême » pour un bébé, un enfant ou un adulte</>,
    p: 'Démarches · Sacrement',
  },
  {
    type: 'Homélie',
    col: 'var(--p-bethleem)',
    t: (
      <>
        Le <em style={{ background: 'var(--c-or-soft)', padding: '0 3px' }}>baptême</em> du Seigneur
      </>
    ),
    p: 'P. Olivier · 12 janv. 2026',
  },
  {
    type: 'Annonce',
    col: 'var(--p-nde)',
    t: (
      <>
        Préparation au <em style={{ background: 'var(--c-or-soft)', padding: '0 3px' }}>baptême</em>{' '}
        — rencontre parents
      </>
    ),
    p: 'NDE · il y a 1 semaine',
  },
  {
    type: 'Événement',
    col: 'var(--p-caissargues)',
    t: (
      <>
        Messe + 3 <em style={{ background: 'var(--c-or-soft)', padding: '0 3px' }}>baptême</em>s
        d'enfants
      </>
    ),
    p: 'Caissargues · dim. 25 mai',
  },
  {
    type: 'Annonce',
    col: 'var(--p-stpierre)',
    t: (
      <>
        <em style={{ background: 'var(--c-or-soft)', padding: '0 3px' }}>Baptême</em> en âge
        scolaire — caté
      </>
    ),
    p: 'St-Pierre · il y a 2 semaines',
  },
]

export const ScreenRecherche = () => (
  <Frame>
    <StatusBar />
    <div style={{ padding: '8px 12px 12px', display: 'flex', alignItems: 'center', gap: 8 }}>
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
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
        }}
      >
        <I.search size={16} color="var(--c-text-muted)" />
        <span style={{ flex: 1, fontSize: 14, color: 'var(--c-text)' }}>baptême</span>
        <I.mic size={16} color="var(--c-secondary)" />
      </div>
    </div>
    <div
      style={{
        display: 'flex',
        gap: 6,
        padding: '0 16px 12px',
        overflowX: 'auto',
        scrollbarWidth: 'none',
      }}
    >
      {['Tout', 'Annonces', 'Homélies', 'Événements', 'Démarches', 'Groupes'].map((c, i) => (
        <span
          key={c}
          className="pill"
          style={
            i === 0
              ? {
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  borderColor: 'var(--c-secondary)',
                }
              : {}
          }
        >
          {c}
        </span>
      ))}
    </div>
    <div className="screen-scroll" style={{ padding: '0 16px', paddingBottom: 90 }}>
      <div style={{ fontSize: 12, color: 'var(--c-text-muted)', marginBottom: 8 }}>
        23 résultats pour <strong style={{ color: 'var(--c-text)' }}>baptême</strong>
      </div>

      {recherchResults.map((r, i) => (
        <div
          key={i}
          style={{
            padding: '14px 0',
            borderBottom: '0.5px solid var(--c-divider)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span
              className="badge"
              style={{ background: `color-mix(in srgb, ${r.col} 14%, transparent)`, color: r.col }}
            >
              {r.type}
            </span>
          </div>
          <div style={{ fontSize: 14.5, fontWeight: 500, lineHeight: 1.35 }}>{r.t}</div>
          <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 5 }}>{r.p}</div>
        </div>
      ))}
    </div>
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /newsletter
// ─────────────────────────────────────────────────────────────

export const ScreenNewsletter = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Newsletter" back={false} />
    <div className="screen-scroll" style={{ paddingBottom: 90, padding: '0 20px' }}>
      <div style={{ textAlign: 'center', padding: '14px 0' }}>
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: 'var(--c-neutral-100)',
            color: 'var(--c-secondary)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}
        >
          <I.mail size={36} />
        </div>
        <Display size={24}>Le digest hebdomadaire</Display>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', marginTop: 8, lineHeight: 1.55 }}>
          Chaque mercredi soir : l'essentiel de la semaine, les homélies, les événements à venir et
          les intentions de la communauté.
        </p>
      </div>

      <div className="card" style={{ padding: 16, marginTop: 8 }}>
        <label className="micro">Adresse email</label>
        <div
          style={{
            marginTop: 8,
            padding: '12px 14px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            background: 'var(--c-surface)',
            fontSize: 14,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)' }}>ton@email.com</span>
        </div>
        <label className="micro" style={{ marginTop: 14, display: 'block' }}>
          Prénom{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)' }}>(facultatif)</span>
        </label>
        <div
          style={{
            marginTop: 8,
            padding: '12px 14px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            background: 'var(--c-surface)',
            fontSize: 14,
          }}
        >
          <span style={{ color: 'var(--c-text-muted)' }}>Marie</span>
        </div>
        <label className="micro" style={{ marginTop: 14, display: 'block' }}>
          Paroisse principale{' '}
          <span style={{ textTransform: 'none', color: 'var(--c-text-faint)' }}>(facultatif)</span>
        </label>
        <div
          style={{
            marginTop: 8,
            padding: '12px 14px',
            border: '1px solid var(--c-border)',
            borderRadius: 'var(--r-2)',
            background: 'var(--c-surface)',
            fontSize: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span className="dot" style={{ background: 'var(--c-text-faint)' }} />
          <span style={{ color: 'var(--c-text-muted)', flex: 1 }}>Choisir une paroisse…</span>
          <ChevDown size={14} color="var(--c-text-muted)" />
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            marginTop: 16,
            fontSize: 12.5,
            lineHeight: 1.5,
          }}
        >
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              border: '1.5px solid var(--c-border-strong)',
              flexShrink: 0,
              marginTop: 1,
            }}
          />
          <span style={{ color: 'var(--c-text-secondary)' }}>
            J'accepte de recevoir le digest hebdomadaire et de me désabonner à tout moment.
          </span>
        </label>
      </div>

      <button className="btn btn-primary btn-block" style={{ marginTop: 14 }}>
        <I.mail size={16} /> M'inscrire
      </button>

      <p
        style={{
          fontSize: 11,
          color: 'var(--c-text-faint)',
          marginTop: 14,
          textAlign: 'center',
          lineHeight: 1.5,
        }}
      >
        Double opt-in · désabonnement en 1 clic · zéro spam · RGPD respecté.
      </p>
    </div>
  </Frame>
)
