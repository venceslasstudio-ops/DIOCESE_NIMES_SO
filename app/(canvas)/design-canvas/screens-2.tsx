'use client'

import {
  I,
  Frame,
  StatusBar,
  Logo,
  ParishBar,
  Navbar,
  AppBar,
  SectionHead,
  Display,
  Avatar,
  LiturgPill,
} from './shared'

// ─────────────────────────────────────────────────────────────
// /prier — Lectures du jour AELF
// ─────────────────────────────────────────────────────────────
export const ScreenPrier = () => (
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
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Logo size={28} />
        <div style={{ fontFamily: 'var(--ff-display)', fontSize: 16, fontWeight: 500 }}>Prier</div>
      </div>
      <div style={{ display: 'flex', gap: 4 }}>
        <button
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
          }}
        >
          <I.search size={18} />
        </button>
        <button
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'transparent',
          }}
        >
          <I.kebab size={18} />
        </button>
      </div>
    </div>
    <ParishBar active="toutes" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      {/* Hero — date + couleur liturgique */}
      <div
        style={{
          margin: '14px 16px 0',
          padding: '20px 18px',
          borderRadius: 'var(--r-5)',
          background: 'linear-gradient(170deg, #ECF4E5 0%, var(--c-surface) 80%)',
          border: '1px solid var(--c-border)',
        }}
      >
        <div className="micro">Vendredi 15 mai 2026</div>
        <Display size={28} style={{ marginTop: 4 }}>
          5<sup style={{ fontSize: 14, fontWeight: 400 }}>e</sup> semaine de Pâques
        </Display>
        <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <LiturgPill couleur="blanc" label="Temps pascal" />
          <span className="pill">
            <I.flame size={11} color="var(--c-or)" /> Octave
          </span>
        </div>
      </div>

      {/* Saint du jour */}
      <SectionHead>Saint du jour</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <div
          className="card"
          style={{ display: 'flex', gap: 12, padding: 14, alignItems: 'center' }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'var(--c-or-soft)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              color: 'var(--c-or)',
            }}
          >
            <I.star size={28} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--ff-display)', fontSize: 17, fontWeight: 500 }}>
              Saint Isidore
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
              Laboureur, patron des agriculteurs.
            </div>
            <div style={{ fontSize: 11, color: 'var(--c-text-faint)', marginTop: 4 }}>
              1070 – 1130 · Madrid
            </div>
          </div>
        </div>
      </div>

      {/* Lectures */}
      <SectionHead
        right={
          <span
            style={{
              fontSize: 12,
              color: 'var(--c-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <I.headphones size={13} /> Écouter
          </span>
        }
      >
        Lectures du jour
      </SectionHead>

      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: 16, marginBottom: 10 }}>
          <div className="micro" style={{ color: 'var(--c-secondary)' }}>
            Première lecture
          </div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15.5,
              fontWeight: 500,
              marginTop: 4,
              fontStyle: 'italic',
            }}
          >
            « Confiez votre cause au Seigneur »
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
            Ac 15, 22-31
          </div>
          <p
            style={{
              fontSize: 14.5,
              lineHeight: 1.65,
              marginTop: 12,
              fontFamily: 'var(--ff-display)',
            }}
          >
            En ces jours-là, les Apôtres et les Anciens décidèrent avec toute l&apos;Église de
            choisir parmi eux des hommes qu&apos;ils enverraient à Antioche avec Paul et Barnabé…
          </p>
        </div>
        <div className="card" style={{ padding: 16, marginBottom: 10 }}>
          <div className="micro" style={{ color: 'var(--c-secondary)' }}>
            Psaume
          </div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15.5,
              fontWeight: 500,
              marginTop: 4,
            }}
          >
            Ps 56 (57)
          </div>
          <p style={{ fontSize: 14.5, lineHeight: 1.65, marginTop: 12 }}>
            <strong>R/ Je te rends grâce parmi les peuples, Seigneur.</strong>
            <br />
            <span
              style={{
                fontFamily: 'var(--ff-display)',
                fontStyle: 'italic',
                color: 'var(--c-text-secondary)',
              }}
            >
              Mon cœur est prêt, mon Dieu, mon cœur est prêt ! Je veux chanter, jouer des hymnes…
            </span>
          </p>
        </div>
        <div
          className="card"
          style={{
            padding: 16,
            background: 'linear-gradient(180deg, #ECF4E5 0%, var(--c-surface) 100%)',
          }}
        >
          <div className="micro" style={{ color: 'var(--c-secondary)' }}>
            Évangile
          </div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 15.5,
              fontWeight: 500,
              marginTop: 4,
              fontStyle: 'italic',
            }}
          >
            « Aimez-vous les uns les autres »
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
            Jn 15, 12-17
          </div>
          <p
            style={{
              fontSize: 15,
              lineHeight: 1.7,
              marginTop: 12,
              fontFamily: 'var(--ff-display)',
              color: 'var(--c-text)',
            }}
          >
            En ce temps-là, Jésus disait à ses disciples : « Mon commandement, le voici : Aimez-vous
            les uns les autres comme je vous ai aimés… »
          </p>
        </div>
      </div>

      <div style={{ padding: '16px 16px 24px' }}>
        <button className="btn btn-secondary btn-block" style={{ background: 'transparent' }}>
          <I.candle size={16} /> Confier une intention
        </button>
      </div>
    </div>
    <Navbar active="prier" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /prier/homelies — liste
// ─────────────────────────────────────────────────────────────
const HomelieCard = ({
  titre,
  pretre,
  paroisse,
  color,
  date,
  duree,
  audio,
  extrait,
}: {
  titre: string
  pretre: string
  paroisse: string
  color: string
  date: string
  duree: string
  audio?: boolean
  extrait?: string
}) => (
  <div className="card" style={{ padding: 14, marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
      <span className="dot" style={{ background: color }} />
      <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
        {paroisse} · {date}
      </span>
      <span style={{ flex: 1 }} />
      {audio && (
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 11.5,
            color: 'var(--c-secondary)',
          }}
        >
          <I.headphones size={13} /> {duree}
        </span>
      )}
    </div>
    <div
      style={{ fontFamily: 'var(--ff-display)', fontSize: 18, fontWeight: 500, lineHeight: 1.25 }}
    >
      {titre}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
      <Avatar name={pretre} size={26} color="var(--c-secondary)" />
      <span style={{ fontSize: 12.5, fontWeight: 500 }}>{pretre}</span>
    </div>
    {extrait && (
      <p style={{ fontSize: 13, color: 'var(--c-text-secondary)', marginTop: 8, lineHeight: 1.5 }}>
        {extrait}
      </p>
    )}
  </div>
)

export const ScreenHomelies = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Homélies"
      subtitle="L'enseignement des prêtres"
      action={<I.filter size={20} />}
    />
    <ParishBar active="toutes" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div
        style={{
          display: 'flex',
          gap: 6,
          padding: '10px 16px 0',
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
        <span className="pill">P. Olivier</span>
        <span className="pill">P. Marc</span>
        <span className="pill">P. Jean</span>
      </div>
      <SectionHead>Cette semaine</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <HomelieCard
          color="var(--p-bethleem)"
          paroisse="Bethléem"
          date="dim. 11 mai"
          duree="8 min"
          audio
          titre="« Demeurez en mon amour »"
          pretre="Père Olivier"
          extrait="Le Christ ne nous demande pas d'aimer comme nous savons aimer, mais comme Lui nous a aimés…"
        />
        <HomelieCard
          color="var(--p-nde)"
          paroisse="NDE"
          date="dim. 11 mai"
          duree="6 min"
          audio
          titre="La joie d'être appelés amis"
          pretre="Père Marc"
          extrait="« Je vous appelle mes amis. » Méditation sur la nouveauté radicale de l'Évangile…"
        />
      </div>
      <SectionHead>Le mois dernier</SectionHead>
      <div style={{ padding: '0 16px 24px' }}>
        <HomelieCard
          color="var(--p-stpierre)"
          paroisse="St-Pierre"
          date="dim. 4 mai"
          duree="9 min"
          audio
          titre="Le bon Pasteur"
          pretre="Père Jean"
        />
        <HomelieCard
          color="var(--p-caissargues)"
          paroisse="Caissargues"
          date="dim. 27 avril"
          duree="7 min"
          audio
          titre="« Paix à vous »"
          pretre="Père Olivier"
        />
      </div>
    </div>
    <Navbar active="prier" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /prier/homelies/[slug] — détail avec lecteur audio
// ─────────────────────────────────────────────────────────────
const AudioPlayer = () => (
  <div
    style={{
      padding: 16,
      borderRadius: 'var(--r-4)',
      background: 'linear-gradient(140deg, var(--c-secondary) 0%, #3A523D 100%)',
      color: '#fff',
      marginTop: 16,
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.1,
        textTransform: 'uppercase',
        opacity: 0.7,
      }}
    >
      <I.headphones size={12} /> En écoute
    </div>
    <div
      style={{
        marginTop: 14,
        position: 'relative',
        height: 4,
        borderRadius: 2,
        background: 'rgba(255,255,255,0.2)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '35%',
          height: '100%',
          borderRadius: 2,
          background: '#fff',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '35%',
          top: -4,
          width: 12,
          height: 12,
          borderRadius: '50%',
          background: '#fff',
          transform: 'translateX(-6px)',
        }}
      />
    </div>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginTop: 8,
        fontSize: 11,
        opacity: 0.7,
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span>02:48</span>
      <span>08:12</span>
    </div>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 14,
      }}
    >
      <span
        style={{
          padding: '4px 8px',
          borderRadius: 'var(--r-pill)',
          background: 'rgba(255,255,255,0.18)',
          fontSize: 11,
          fontWeight: 600,
        }}
      >
        1×{' '}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <button
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'rgba(255,255,255,0.18)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          −15
        </button>
        <button
          style={{
            width: 52,
            height: 52,
            borderRadius: 26,
            border: 'none',
            background: '#fff',
            color: 'var(--c-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <I.play size={22} fill style={{ marginLeft: 2 }} />
        </button>
        <button
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            border: 'none',
            background: 'rgba(255,255,255,0.18)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          +15
        </button>
      </div>
      <I.download size={18} color="rgba(255,255,255,0.7)" />
    </div>
  </div>
)

export const ScreenHomelieDetail = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Homélie" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '4px 20px 0' }}>
        <div className="micro" style={{ color: 'var(--p-bethleem)' }}>
          Bethléem · dimanche 11 mai 2026
        </div>
        <Display size={26} italic style={{ marginTop: 8 }}>
          « Demeurez en mon amour »
        </Display>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
          <Avatar name="Père Olivier" size={36} color="var(--c-secondary)" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>Père Olivier Dumas</div>
            <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>Curé · 8 min</div>
          </div>
        </div>

        <AudioPlayer />

        <div style={{ marginTop: 22 }}>
          <div className="micro" style={{ marginBottom: 10 }}>
            Transcription
          </div>
          <p
            style={{
              fontSize: 14.5,
              lineHeight: 1.7,
              color: 'var(--c-text)',
              fontFamily: 'var(--ff-display)',
            }}
          >
            Frères et sœurs, l&apos;Évangile que nous venons d&apos;entendre nous place au cœur du
            Discours après la Cène. Jésus, à quelques heures de sa Passion, livre à ses disciples ce
            qu&apos;il y a de plus essentiel.
          </p>
          <p
            style={{
              fontSize: 14.5,
              lineHeight: 1.7,
              color: 'var(--c-text)',
              marginTop: 14,
              fontFamily: 'var(--ff-display)',
            }}
          >
            « Demeurez en mon amour. » Ce verbe — <em>demeurer</em> — revient onze fois dans ce
            passage. Ce n&apos;est pas un hasard : il est la clé de la vie chrétienne…
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
          {['🕊️ 12', '🙏 18', '❤️ 5', '✝️ 2'].map((r) => (
            <span key={r} className="pill">
              {r}
            </span>
          ))}
        </div>

        <div
          className="card"
          style={{
            marginTop: 20,
            padding: 14,
            background: 'var(--c-neutral-100)',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <I.bell size={20} color="var(--c-secondary)" />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>
              S&apos;abonner aux homélies de P. Olivier
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>
              Notification dès publication
            </div>
          </div>
          <button
            className="btn btn-primary"
            style={{ padding: '8px 14px', minHeight: 0, fontSize: 13 }}
          >
            Activer
          </button>
        </div>
      </div>
    </div>
    <Navbar active="prier" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /prier/intentions
// ─────────────────────────────────────────────────────────────
export const ScreenIntentions = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Intentions" />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '4px 20px 0' }}>
        <Display size={24}>Confier une intention</Display>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', marginTop: 8, lineHeight: 1.55 }}>
          Tes intentions sont confiées à la prière des paroissiens et des prêtres. Elles paraîtront
          après relecture.
        </p>

        <div className="card" style={{ marginTop: 18, padding: 14 }}>
          <label className="micro" style={{ display: 'block', marginBottom: 8 }}>
            Mon intention
          </label>
          <div
            style={{
              minHeight: 90,
              padding: '10px 12px',
              borderRadius: 'var(--r-2)',
              border: '1px solid var(--c-border)',
              background: 'var(--c-bg)',
              fontSize: 14,
              color: 'var(--c-text-muted)',
              lineHeight: 1.5,
              fontStyle: 'italic',
            }}
          >
            Pour ma grand-mère hospitalisée, qu&apos;elle trouve réconfort dans la prière de
            l&apos;Église…
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <span
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  background: 'var(--c-secondary)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <I.check size={12} />
              </span>
              Rester anonyme
            </label>
            <span
              style={{
                fontSize: 11,
                color: 'var(--c-text-faint)',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              89 / 500
            </span>
          </div>
        </div>

        <button className="btn btn-primary btn-block" style={{ marginTop: 14 }}>
          <I.candle size={16} /> Confier mon intention
        </button>
      </div>

      <SectionHead>Intentions de la communauté</SectionHead>
      <div style={{ padding: '0 16px' }}>
        {[
          {
            m: "Pour Élise qui passe son bac, qu'elle réussisse et garde confiance.",
            a: 'Anonyme',
            p: 'NDE',
            d: 'il y a 2 h',
          },
          {
            m: 'En action de grâce pour la naissance de notre fille Margaux.',
            a: 'Sarah et Antoine',
            p: 'Bethléem',
            d: 'hier',
          },
          {
            m: "Pour le repos de l'âme de mon père, et la consolation de ma mère.",
            a: 'Anonyme',
            p: 'St-Pierre',
            d: 'il y a 2 j',
          },
          {
            m: 'Pour la paix dans nos familles, pour ceux qui souffrent dans le silence.',
            a: 'Lucas R.',
            p: 'Caissargues',
            d: 'il y a 3 j',
          },
        ].map((it, i) => (
          <div
            key={i}
            className="card"
            style={{
              padding: 14,
              marginBottom: 10,
              background: 'linear-gradient(180deg, var(--c-or-soft) 0%, transparent 100%)',
              borderColor: 'rgba(201,154,77,0.25)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <I.candle size={20} color="var(--c-or)" style={{ marginTop: 2 }} />
              <p
                style={{
                  flex: 1,
                  margin: 0,
                  fontFamily: 'var(--ff-display)',
                  fontSize: 15,
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                  color: 'var(--c-text-secondary)',
                }}
              >
                « {it.m} »
              </p>
            </div>
            <div
              style={{
                marginTop: 10,
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 11.5,
                color: 'var(--c-text-muted)',
              }}
            >
              <span>
                — {it.a} · {it.p}
              </span>
              <span>{it.d}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
    <Navbar active="prier" badge={3} />
  </Frame>
)
