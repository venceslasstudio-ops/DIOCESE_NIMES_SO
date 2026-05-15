'use client'

import {
  I,
  ChevLeft,
  ChevRight,
  ChevDown,
  ChatBubble,
  MapPin,
  HandHeart,
  Frame,
  StatusBar,
  AppBar,
  ParishBar,
  Navbar,
  SectionHead,
  Display,
  Avatar,
  ImgPlaceholder,
} from './shared'

// ─────────────────────────────────────────────────────────────
// /communaute — hub
// ─────────────────────────────────────────────────────────────
export const ScreenCommunauteHub = () => {
  const cards: { t: string; d: string; ic: string; bg: string; fg: string }[] = [
    {
      t: 'Calendrier',
      d: 'Messes, événements, fêtes',
      ic: 'calendar',
      bg: '#ECF4E5',
      fg: 'var(--c-secondary)',
    },
    {
      t: 'Groupes',
      d: '14 groupes paroissiaux',
      ic: 'people',
      bg: 'var(--c-bleu-soft)',
      fg: 'var(--c-bleu)',
    },
    {
      t: 'Bénévolat',
      d: '8 missions ouvertes',
      ic: 'handHeart',
      bg: 'var(--c-rose-soft)',
      fg: 'var(--c-rouge)',
    },
    {
      t: 'Petites annonces',
      d: 'Entre paroissiens',
      ic: 'chatBubble',
      bg: 'var(--c-or-soft)',
      fg: 'var(--c-or)',
    },
  ]
  return (
    <Frame>
      <StatusBar />
      <div style={{ padding: '12px 16px 4px' }}>
        <div className="micro" style={{ marginBottom: 4 }}>
          Ensemble paroissial
        </div>
        <Display size={26}>La communauté</Display>
        <p style={{ fontSize: 13.5, color: 'var(--c-text-muted)', marginTop: 8 }}>
          Calendrier, groupes, missions, échanges. Tout ce qui fait vivre nos paroisses.
        </p>
      </div>
      <ParishBar active="toutes" />
      <div className="screen-scroll" style={{ paddingBottom: 90 }}>
        <div
          style={{
            padding: '14px 16px 0',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
          }}
        >
          {cards.map((c) => {
            const Ic =
              c.ic === 'handHeart'
                ? HandHeart
                : c.ic === 'chatBubble'
                  ? ChatBubble
                  : I[c.ic as keyof typeof I]
            return (
              <div
                key={c.t}
                style={{
                  padding: 16,
                  borderRadius: 'var(--r-4)',
                  background: c.bg,
                  border: '1px solid var(--c-border)',
                  minHeight: 130,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Ic size={26} color={c.fg} />
                <div>
                  <div
                    style={{
                      fontFamily: 'var(--ff-display)',
                      fontSize: 17,
                      fontWeight: 500,
                      color: c.fg,
                    }}
                  >
                    {c.t}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 4 }}>
                    {c.d}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ padding: '14px 16px 0' }}>
          <div
            className="card"
            style={{ padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: 'var(--c-violet-soft)',
                color: 'var(--c-violet)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <I.chat size={22} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Messagerie</div>
              <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>
                3 conversations · 1 non lu
              </div>
            </div>
            <ChevRight size={18} color="var(--c-text-muted)" />
          </div>
        </div>

        <SectionHead>À ne pas manquer cette semaine</SectionHead>
        <div style={{ padding: '0 16px 24px' }}>
          {[
            {
              d: 'sam.',
              dn: 18,
              t: 'Kermesse de printemps',
              l: 'Caissargues · 10h–18h',
              col: 'var(--p-caissargues)',
            },
            {
              d: 'dim.',
              dn: 19,
              t: 'Pèlerinage diocésain',
              l: 'Lourdes · départ 6h',
              col: 'var(--p-nde)',
            },
          ].map((e, i) => (
            <div
              key={i}
              className="card"
              style={{
                padding: 12,
                marginBottom: 8,
                display: 'flex',
                gap: 12,
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  width: 50,
                  padding: 6,
                  borderRadius: 'var(--r-2)',
                  background: 'var(--c-neutral-100)',
                  textAlign: 'center',
                  color: e.col,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: 0.06,
                  }}
                >
                  {e.d}
                </div>
                <div
                  style={{
                    fontFamily: 'var(--ff-display)',
                    fontSize: 22,
                    fontWeight: 600,
                    lineHeight: 1,
                  }}
                >
                  {e.dn}
                </div>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14 }}>{e.t}</div>
                <div style={{ fontSize: 12, color: 'var(--c-text-muted)' }}>{e.l}</div>
              </div>
              <ChevRight size={18} color="var(--c-text-muted)" />
            </div>
          ))}
        </div>
      </div>
      <Navbar active="communaute" badge={3} />
    </Frame>
  )
}

// ─────────────────────────────────────────────────────────────
// /communaute/calendrier — vue agenda
// ─────────────────────────────────────────────────────────────
interface EventRowProps {
  heure: string
  titre: string
  lieu: string
  cat: string
  col: string
  special?: boolean
}

const EventRow = ({ heure, titre, lieu, cat, col, special }: EventRowProps) => (
  <div
    style={{
      display: 'flex',
      gap: 12,
      padding: '10px 0',
      borderBottom: '1px solid var(--c-divider)',
    }}
  >
    <div style={{ width: 56, flexShrink: 0 }}>
      <div
        style={{
          fontFamily: 'var(--ff-mono)',
          fontSize: 13,
          fontWeight: 500,
          color: 'var(--c-text)',
        }}
      >
        {heure}
      </div>
    </div>
    <div style={{ width: 3, background: col, borderRadius: 2, flexShrink: 0 }} />
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>{titre}</div>
      <div
        style={{
          display: 'flex',
          gap: 6,
          marginTop: 4,
          fontSize: 11.5,
          color: 'var(--c-text-muted)',
          alignItems: 'center',
        }}
      >
        <MapPin size={11} /> {lieu}
      </div>
      <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
        <span
          className="badge"
          style={{
            background: `color-mix(in srgb, ${col} 14%, transparent)`,
            color: col,
            padding: '2px 6px',
          }}
        >
          {cat}
        </span>
        {special && (
          <span
            className="badge"
            style={{
              background: 'var(--c-violet-soft)',
              color: 'var(--c-violet)',
              padding: '2px 6px',
            }}
          >
            Spéciale
          </span>
        )}
      </div>
    </div>
  </div>
)

export const ScreenCalendrier = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Calendrier" action={<I.search size={20} />} />
    <ParishBar active="toutes" />
    <div style={{ display: 'flex', gap: 4, padding: '10px 16px 6px' }}>
      <div
        style={{
          flex: 1,
          padding: 4,
          borderRadius: 'var(--r-pill)',
          background: 'var(--c-neutral-100)',
          display: 'flex',
        }}
      >
        <button
          style={{
            flex: 1,
            padding: '8px 0',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'var(--c-surface)',
            fontWeight: 600,
            fontSize: 13,
            boxShadow: 'var(--sh-1)',
          }}
        >
          <I.list size={14} style={{ verticalAlign: -2, marginRight: 4 }} /> Agenda
        </button>
        <button
          style={{
            flex: 1,
            padding: '8px 0',
            borderRadius: 'var(--r-pill)',
            border: 'none',
            background: 'transparent',
            color: 'var(--c-text-muted)',
            fontSize: 13,
          }}
        >
          <I.grid size={14} style={{ verticalAlign: -2, marginRight: 4 }} /> Mois
        </button>
      </div>
    </div>

    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '6px 16px 0' }}>
        <div className="micro" style={{ marginTop: 8 }}>
          Aujourd'hui · ven. 15 mai
        </div>
        <div style={{ marginTop: 8 }}>
          <EventRow
            heure="07:00"
            titre="Messe matinale"
            lieu="Bethléem"
            cat="Messe"
            col="var(--p-bethleem)"
          />
          <EventRow
            heure="12:15"
            titre="Messe quotidienne"
            lieu="NDE"
            cat="Messe"
            col="var(--p-nde)"
          />
          <EventRow
            heure="18:30"
            titre="Vêpres + adoration"
            lieu="St-Pierre"
            cat="Prière"
            col="var(--p-stpierre)"
          />
          <EventRow
            heure="20:30"
            titre="Veillée d'adoration"
            lieu="Bethléem"
            cat="Prière"
            col="var(--p-bethleem)"
            special
          />
        </div>
        <div className="micro" style={{ marginTop: 22 }}>
          Demain · sam. 16 mai
        </div>
        <div style={{ marginTop: 8 }}>
          <EventRow
            heure="09:00"
            titre="Caté enfants"
            lieu="Caissargues"
            cat="Caté"
            col="var(--p-caissargues)"
          />
          <EventRow
            heure="11:00"
            titre="Mariage Léa & Thomas"
            lieu="NDE"
            cat="Sacrement"
            col="var(--p-nde)"
          />
          <EventRow
            heure="18:00"
            titre="Messe anticipée"
            lieu="St-Césaire"
            cat="Messe"
            col="var(--p-stcesaire)"
          />
        </div>
        <div className="micro" style={{ marginTop: 22 }}>
          Dim. 17 mai · Pentecôte
        </div>
        <div style={{ marginTop: 8 }}>
          <EventRow
            heure="09:30"
            titre="Messe solennelle"
            lieu="NDE"
            cat="Solennité"
            col="var(--p-nde)"
            special
          />
          <EventRow
            heure="10:30"
            titre="Messe + baptêmes"
            lieu="Bethléem"
            cat="Messe"
            col="var(--p-bethleem)"
          />
          <EventRow
            heure="11:00"
            titre="Messe"
            lieu="St-Pierre"
            cat="Messe"
            col="var(--p-stpierre)"
          />
        </div>
      </div>
      <div style={{ padding: '20px 16px 24px' }}>
        <button className="btn btn-secondary btn-block">
          <I.refresh size={16} /> Charger 30 jours de plus
        </button>
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /communaute/calendrier — vue mois
// ─────────────────────────────────────────────────────────────
export const ScreenCalendrierMois = () => {
  const days = Array.from({ length: 35 }, (_, i) => i - 3) // mock: previous-month tail + may
  return (
    <Frame>
      <StatusBar />
      <AppBar title="Calendrier" action={<I.search size={20} />} />
      <ParishBar active="toutes" />
      <div style={{ display: 'flex', gap: 4, padding: '10px 16px 6px' }}>
        <div
          style={{
            flex: 1,
            padding: 4,
            borderRadius: 'var(--r-pill)',
            background: 'var(--c-neutral-100)',
            display: 'flex',
          }}
        >
          <button
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              background: 'transparent',
              color: 'var(--c-text-muted)',
              fontSize: 13,
            }}
          >
            <I.list size={14} style={{ verticalAlign: -2, marginRight: 4 }} /> Agenda
          </button>
          <button
            style={{
              flex: 1,
              padding: '8px 0',
              borderRadius: 'var(--r-pill)',
              border: 'none',
              background: 'var(--c-surface)',
              fontWeight: 600,
              fontSize: 13,
              boxShadow: 'var(--sh-1)',
            }}
          >
            <I.grid size={14} style={{ verticalAlign: -2, marginRight: 4 }} /> Mois
          </button>
        </div>
      </div>

      <div className="screen-scroll" style={{ paddingBottom: 90 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 20px 8px',
          }}
        >
          <button style={{ background: 'transparent', border: 'none', padding: 6 }}>
            <ChevLeft size={18} />
          </button>
          <Display size={20}>Mai 2026</Display>
          <button style={{ background: 'transparent', border: 'none', padding: 6 }}>
            <ChevRight size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 2,
            padding: '0 12px',
            fontSize: 10,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: 0.08,
            color: 'var(--c-text-muted)',
          }}
        >
          {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
            <div key={i} style={{ textAlign: 'center', padding: '6px 0' }}>
              {d}
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 1fr)',
            gap: 2,
            padding: '0 12px',
          }}
        >
          {days.map((d, i) => {
            const isCur = d >= 1 && d <= 31
            const isToday = d === 15
            const dots: [number, string[]][] = [
              [3, ['var(--p-nde)']],
              [5, ['var(--p-bethleem)', 'var(--p-stpierre)']],
              [11, ['var(--p-bethleem)', 'var(--p-nde)']],
              [15, ['var(--p-bethleem)', 'var(--p-nde)', 'var(--p-stpierre)']],
              [
                17,
                [
                  'var(--p-bethleem)',
                  'var(--p-nde)',
                  'var(--p-stpierre)',
                  'var(--p-caissargues)',
                  'var(--p-stcesaire)',
                ],
              ],
              [22, ['var(--p-stcesaire)']],
              [25, ['var(--p-caissargues)']],
            ]
            const cellDots = dots.find((x) => x[0] === d)?.[1] ?? []
            return (
              <div
                key={i}
                style={{
                  aspectRatio: '1 / 1.1',
                  borderRadius: 'var(--r-2)',
                  background: isToday ? 'var(--c-secondary)' : 'transparent',
                  border: isCur && !isToday ? '1px solid var(--c-divider)' : 'none',
                  color: isToday ? '#fff' : isCur ? 'var(--c-text)' : 'var(--c-text-faint)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '6px 0',
                  fontSize: 13,
                  fontWeight: isToday ? 600 : 500,
                  position: 'relative',
                }}
              >
                <span>{isCur ? d : d <= 0 ? 28 + d : d - 31}</span>
                <div style={{ display: 'flex', gap: 2, marginTop: 'auto', marginBottom: 4 }}>
                  {cellDots.slice(0, 3).map((c, j) => (
                    <span
                      key={j}
                      style={{
                        width: 4,
                        height: 4,
                        borderRadius: 2,
                        background: isToday ? '#fff' : c,
                      }}
                    />
                  ))}
                  {cellDots.length > 3 && (
                    <span
                      style={{
                        fontSize: 8,
                        fontWeight: 600,
                        color: isToday ? '#fff' : 'var(--c-text-muted)',
                        marginLeft: 1,
                      }}
                    >
                      +{cellDots.length - 3}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        <div style={{ padding: '16px 16px 24px' }}>
          <div className="micro">Vendredi 15 mai · 4 événements</div>
          <div className="card" style={{ marginTop: 10, padding: 0 }}>
            <EventRow
              heure="07:00"
              titre="Messe matinale"
              lieu="Bethléem"
              cat="Messe"
              col="var(--p-bethleem)"
            />
            <EventRow
              heure="12:15"
              titre="Messe quotidienne"
              lieu="NDE"
              cat="Messe"
              col="var(--p-nde)"
            />
            <EventRow
              heure="20:30"
              titre="Veillée d'adoration"
              lieu="Bethléem"
              cat="Prière"
              col="var(--p-bethleem)"
              special
            />
          </div>
        </div>
      </div>
      <Navbar active="communaute" badge={3} />
    </Frame>
  )
}

// ─────────────────────────────────────────────────────────────
// /communaute/calendrier/[slug] — détail événement
// ─────────────────────────────────────────────────────────────
export const ScreenEvenement = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Événement" action={<I.share size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '0 16px' }}>
        <ImgPlaceholder
          height={160}
          label="kermesse · stands"
          accent="var(--p-caissargues)"
          radius="var(--r-4)"
        />
      </div>
      <div style={{ padding: '14px 20px 0' }}>
        <div style={{ display: 'flex', gap: 5 }}>
          <span className="dot" style={{ background: 'var(--p-caissargues)' }} />
          <span
            style={{
              fontSize: 11.5,
              color: 'var(--c-text-muted)',
              textTransform: 'uppercase',
              letterSpacing: 0.08,
              fontWeight: 600,
            }}
          >
            Caissargues · Kermesse
          </span>
        </div>
        <Display size={26} style={{ marginTop: 6 }}>
          Kermesse de printemps
        </Display>

        <div style={{ display: 'flex', gap: 16, marginTop: 14, flexWrap: 'wrap' }}>
          <div>
            <div className="micro">Quand</div>
            <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>sam. 18 mai · 10h–18h</div>
          </div>
          <div>
            <div className="micro">Où</div>
            <div style={{ fontSize: 14, fontWeight: 500, marginTop: 2 }}>Salle Saint-Côme</div>
          </div>
        </div>

        <p
          style={{ fontSize: 14, color: 'var(--c-text-secondary)', marginTop: 16, lineHeight: 1.6 }}
        >
          Notre traditionnelle kermesse revient ! Stands enfants, restauration sur place, tombola,
          animations musicales. Tous les bénéfices iront à la rénovation des cloches de l'église.
        </p>

        <div className="card" style={{ marginTop: 18, padding: 14 }}>
          <div className="micro">Inscription</div>
          <div style={{ marginTop: 6, fontSize: 13.5, color: 'var(--c-text-secondary)' }}>
            L'événement est ouvert à tous, sans inscription nominative. Pour le repas du midi :
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <div style={{ flex: 1 }}>
              <label className="micro" style={{ fontSize: 10 }}>
                Adultes
              </label>
              <div
                style={{
                  marginTop: 4,
                  padding: '10px 12px',
                  border: '1px solid var(--c-border)',
                  borderRadius: 'var(--r-2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 600 }}>2</span>
                <ChevDown size={14} />
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <label className="micro" style={{ fontSize: 10 }}>
                Enfants
              </label>
              <div
                style={{
                  marginTop: 4,
                  padding: '10px 12px',
                  border: '1px solid var(--c-border)',
                  borderRadius: 'var(--r-2)',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontWeight: 600 }}>3</span>
                <ChevDown size={14} />
              </div>
            </div>
          </div>
          <div style={{ marginTop: 10, fontSize: 11.5, color: 'var(--c-text-muted)' }}>
            <I.info size={11} style={{ verticalAlign: -1, marginRight: 3 }} /> 42 places restantes /
            80
          </div>
          <button className="btn btn-primary btn-block" style={{ marginTop: 14 }}>
            S'inscrire au repas
          </button>
        </div>

        <button className="btn btn-secondary btn-block" style={{ marginTop: 10 }}>
          <I.calendar size={16} /> Ajouter à mon calendrier
        </button>

        <div className="card" style={{ marginTop: 18, padding: 0, overflow: 'hidden' }}>
          <ImgPlaceholder height={120} label="carte · OSM" accent="var(--c-bleu)" radius="0" />
          <div style={{ padding: 12, fontSize: 12.5 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <MapPin size={14} /> Salle Saint-Côme
            </div>
            <div style={{ color: 'var(--c-text-muted)', marginTop: 2, marginLeft: 20 }}>
              12 rue de la République · Caissargues
            </div>
          </div>
        </div>
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /communaute/groupes
// ─────────────────────────────────────────────────────────────
interface GroupCardProps {
  nom: string
  cat: string
  paroisse: string
  col: string
  members: number
  img?: string
}

const GroupCard = ({ nom, cat, paroisse, col, members, img }: GroupCardProps) => (
  <div
    style={{
      background: 'var(--c-surface)',
      borderRadius: 'var(--r-3)',
      border: '1px solid var(--c-border)',
      overflow: 'hidden',
    }}
  >
    <ImgPlaceholder height={84} label={img || cat.toLowerCase()} accent={col} radius="0" />
    <div style={{ padding: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          className="badge"
          style={{
            background: `color-mix(in srgb, ${col} 14%, transparent)`,
            color: col,
            padding: '2px 6px',
          }}
        >
          {cat}
        </span>
        <span className="dot" style={{ background: col }} />
      </div>
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 15,
          fontWeight: 500,
          marginTop: 6,
          lineHeight: 1.2,
        }}
      >
        {nom}
      </div>
      <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 3 }}>
        {paroisse} · {members} membres
      </div>
    </div>
  </div>
)

export const ScreenGroupes = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Groupes" subtitle="14 groupes dans l'ensemble" action={<I.filter size={20} />} />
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
        {['Tous', 'Chorale', 'Catéchèse', 'Scouts', 'EAP', 'Jeunes', 'Liturgie'].map((c, i) => (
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

      <div
        style={{
          padding: '16px 16px 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
        }}
      >
        <GroupCard
          nom="Chorale Sainte-Cécile"
          cat="Chorale"
          paroisse="Bethléem"
          col="var(--p-bethleem)"
          members={18}
          img="chorale"
        />
        <GroupCard
          nom="Scouts unitaires de France"
          cat="Scouts"
          paroisse="NDE"
          col="var(--p-nde)"
          members={42}
          img="scouts"
        />
        <GroupCard
          nom="Caté CE2-CM1"
          cat="Catéchèse"
          paroisse="Caissargues"
          col="var(--p-caissargues)"
          members={24}
          img="caté · enfants"
        />
        <GroupCard
          nom="Équipes Notre-Dame"
          cat="Couples"
          paroisse="St-Pierre"
          col="var(--p-stpierre)"
          members={8}
          img="équipes"
        />
        <GroupCard
          nom="Aumônerie collège"
          cat="Jeunes"
          paroisse="St-Césaire"
          col="var(--p-stcesaire)"
          members={15}
          img="ados"
        />
        <GroupCard
          nom="Service liturgique"
          cat="Liturgie"
          paroisse="NDE"
          col="var(--p-nde)"
          members={12}
          img="liturgie"
        />
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /communaute/groupes/[slug] — mini-espace
// ─────────────────────────────────────────────────────────────
export const ScreenGroupeDetail = () => (
  <Frame>
    <StatusBar />
    <AppBar title="" action={<I.kebab size={20} />} />
    <div className="screen-scroll" style={{ paddingBottom: 90 }}>
      <div style={{ padding: '0 16px' }}>
        <ImgPlaceholder
          height={180}
          label="chorale · répétition"
          accent="var(--p-bethleem)"
          radius="var(--r-4)"
        />
      </div>
      <div style={{ padding: '14px 20px 0' }}>
        <span
          className="badge"
          style={{
            background: 'color-mix(in srgb, var(--p-bethleem) 14%, transparent)',
            color: 'var(--p-bethleem)',
          }}
        >
          Chorale
        </span>
        <Display size={24} style={{ marginTop: 10 }}>
          Chorale Sainte-Cécile
        </Display>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 6,
            fontSize: 12.5,
            color: 'var(--c-text-muted)',
          }}
        >
          <span className="dot" style={{ background: 'var(--p-bethleem)' }} />
          Bethléem · 18 membres
        </div>

        <p
          style={{ fontSize: 14, color: 'var(--c-text-secondary)', marginTop: 16, lineHeight: 1.6 }}
        >
          La chorale anime la messe dominicale de 10h30 et accompagne les fêtes liturgiques. Nous
          répétons chaque mardi soir à 20h30 dans la salle paroissiale. Pas besoin de savoir lire la
          musique — la bonne volonté suffit !
        </p>

        <div className="card" style={{ marginTop: 16, padding: 14 }}>
          <div className="micro" style={{ marginBottom: 8 }}>
            Responsable
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name="Catherine Mouret" size={42} color="var(--p-bethleem)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Catherine Mouret</div>
              <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>Cheffe de chœur</div>
            </div>
            <button
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                border: '1px solid var(--c-border)',
                background: 'var(--c-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <I.mail size={16} color="var(--c-secondary)" />
            </button>
          </div>
        </div>

        <div className="card" style={{ marginTop: 10, padding: 14 }}>
          <div className="micro" style={{ marginBottom: 10 }}>
            Prochaines répétitions
          </div>
          {[
            { d: 'Mar.', dn: '20 mai', h: '20h30 · salle paroissiale' },
            { d: 'Mar.', dn: '27 mai', h: '20h30 · salle paroissiale' },
            { d: 'Sam.', dn: '31 mai', h: '15h · répétition générale' },
          ].map((r, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderBottom: i < 2 ? '1px solid var(--c-divider)' : 'none',
              }}
            >
              <div style={{ fontSize: 13 }}>
                <span style={{ fontWeight: 600 }}>
                  {r.d} {r.dn}
                </span>
                <span style={{ color: 'var(--c-text-muted)', marginLeft: 8 }}>{r.h}</span>
              </div>
            </div>
          ))}
        </div>

        <button className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
          <I.mail size={16} /> Rejoindre la chorale
        </button>
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /communaute/benevolat — missions
// ─────────────────────────────────────────────────────────────
interface MissionCardProps {
  titre: string
  cat: string
  paroisse: string
  col: string
  places: number
  comp: string[]
  urgent?: boolean
}

const MissionCard = ({ titre, cat, paroisse, col, places, comp, urgent }: MissionCardProps) => (
  <div className="card" style={{ padding: 14, marginBottom: 10 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
      <span className="dot" style={{ background: col }} />
      <span style={{ fontSize: 11.5, color: 'var(--c-text-muted)' }}>{paroisse}</span>
      <span style={{ flex: 1 }} />
      {urgent && (
        <span
          className="badge"
          style={{ background: 'var(--c-rouge-soft)', color: 'var(--c-urgent)' }}
        >
          Urgent
        </span>
      )}
      <span
        className="badge"
        style={{ background: 'var(--c-neutral-100)', color: 'var(--c-text-secondary)' }}
      >
        {cat}
      </span>
    </div>
    <div
      style={{ fontFamily: 'var(--ff-display)', fontSize: 16.5, fontWeight: 500, lineHeight: 1.25 }}
    >
      {titre}
    </div>
    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
      {comp.map((c) => (
        <span key={c} className="pill" style={{ fontSize: 10.5, padding: '3px 8px' }}>
          {c}
        </span>
      ))}
    </div>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 12,
      }}
    >
      <span style={{ fontSize: 12, color: 'var(--c-text-secondary)' }}>
        <strong>{places}</strong> places restantes
      </span>
      <button
        className="btn btn-secondary"
        style={{ padding: '8px 14px', minHeight: 0, fontSize: 13 }}
      >
        <HandHeart size={14} /> Je veux aider
      </button>
    </div>
  </div>
)

export const ScreenBenevolat = () => (
  <Frame>
    <StatusBar />
    <AppBar title="Bénévolat" subtitle="8 missions ouvertes" action={<I.filter size={20} />} />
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
        <span
          className="pill"
          style={{
            background: 'var(--c-rouge-soft)',
            color: 'var(--c-urgent)',
            borderColor: 'transparent',
          }}
        >
          Urgentes
        </span>
        <span className="pill">Liturgie</span>
        <span className="pill">Caté</span>
        <span className="pill">Accueil</span>
      </div>

      <SectionHead>Urgent</SectionHead>
      <div style={{ padding: '0 16px' }}>
        <MissionCard
          titre="Accompagner les répétitions de chant pour la Pentecôte"
          cat="Liturgie"
          paroisse="NDE"
          col="var(--p-nde)"
          places={2}
          comp={['Chant', 'Disponible mardis']}
          urgent
        />
        <MissionCard
          titre="Servir l'autel pour la veillée pascale"
          cat="Servants"
          paroisse="Bethléem"
          col="var(--p-bethleem)"
          places={4}
          comp={['11-18 ans', 'Samedi soir']}
          urgent
        />
      </div>

      <SectionHead>Toutes les missions</SectionHead>
      <div style={{ padding: '0 16px 24px' }}>
        <MissionCard
          titre="Catéchiste CE1 — un mercredi sur deux"
          cat="Caté"
          paroisse="Caissargues"
          col="var(--p-caissargues)"
          places={1}
          comp={['Pédagogie', 'Engagement annuel']}
        />
        <MissionCard
          titre="Accueil paroissial samedi matin"
          cat="Accueil"
          paroisse="St-Pierre"
          col="var(--p-stpierre)"
          places={3}
          comp={['1 fois / mois', 'Sourire']}
        />
        <MissionCard
          titre="Visite aux personnes isolées"
          cat="Solidarité"
          paroisse="St-Césaire"
          col="var(--p-stcesaire)"
          places={6}
          comp={['Voiture utile', 'Écoute']}
        />
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)

// ─────────────────────────────────────────────────────────────
// /communaute/annonces — petites annonces paroissiens
// ─────────────────────────────────────────────────────────────
interface PetiteCardProps {
  cat: string
  titre: string
  paroisse: string
  col: string
  auth: string
  time: string
  prix?: string
  img?: string
}

const PetiteCard = ({ cat, titre, paroisse, col, auth, time, prix, img }: PetiteCardProps) => (
  <div className="card" style={{ padding: 12, marginBottom: 10, display: 'flex', gap: 12 }}>
    <ImgPlaceholder height={90} label={img} accent={col} radius="var(--r-2)" />
    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <span
          className="badge"
          style={{
            background: `color-mix(in srgb, ${col} 14%, transparent)`,
            color: col,
            padding: '1px 6px',
            fontSize: 9.5,
          }}
        >
          {cat}
        </span>
      </div>
      <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 5, lineHeight: 1.25 }}>{titre}</div>
      <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 'auto' }}>
        {auth} · {paroisse} · {time}
      </div>
      {prix && (
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--c-text)', marginTop: 4 }}>
          {prix}
        </div>
      )}
    </div>
  </div>
)

export const ScreenPetitesAnnonces = () => (
  <Frame>
    <StatusBar />
    <AppBar
      title="Petites annonces"
      subtitle="Entre paroissiens"
      action={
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
          <I.plus size={18} />
        </button>
      }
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
        {['Tout', 'Don', 'Vente', 'Service', 'Covoiturage', 'Recherche'].map((c, i) => (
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
      <div style={{ padding: '14px 16px 24px' }}>
        <PetiteCard
          cat="DON"
          titre="Berceau bébé en bon état à donner"
          paroisse="Bethléem"
          col="var(--p-bethleem)"
          auth="C. M."
          time="hier"
          img="berceau"
        />
        <PetiteCard
          cat="COVOIT"
          titre="Lourdes 12 août — 2 places côté passager"
          paroisse="NDE"
          col="var(--p-nde)"
          auth="P. L."
          time="il y a 2 j"
          img="voiture"
        />
        <PetiteCard
          cat="SERVICE"
          titre="Aide aux devoirs collège, gratuit"
          paroisse="St-Césaire"
          col="var(--p-stcesaire)"
          auth="M. R."
          time="il y a 3 j"
          img="livres"
        />
        <PetiteCard
          cat="VENTE"
          titre="Vélo enfant 5-8 ans, peu servi"
          paroisse="Caissargues"
          col="var(--p-caissargues)"
          auth="A. D."
          time="il y a 4 j"
          prix="40 €"
          img="vélo · jaune"
        />
      </div>
    </div>
    <Navbar active="communaute" badge={3} />
  </Frame>
)
