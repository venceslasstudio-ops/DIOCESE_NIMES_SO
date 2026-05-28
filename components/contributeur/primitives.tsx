'use client'

import Link from 'next/link'
import * as React from 'react'

import { I, type IconName } from './icons'

// ─────────────────────────────────────────────────────────────
// Roles
// ─────────────────────────────────────────────────────────────
export type Role = 'pretre' | 'contributeur' | 'moderateur' | 'super'

export const ROLES: Record<Role, { label: string; short: string; color: string; bg: string }> = {
  pretre: { label: 'Prêtre', short: 'Prêtre', color: 'var(--c-or)', bg: 'var(--c-or-soft)' },
  contributeur: {
    label: 'Contributeur',
    short: 'Contrib.',
    color: 'var(--c-primary)',
    bg: 'var(--c-sage-soft)',
  },
  moderateur: {
    label: 'Modérateur',
    short: 'Modéra.',
    color: 'var(--lit-violet)',
    bg: '#ECE4F4',
  },
  super: {
    label: 'Super-admin',
    short: 'Super-admin',
    color: 'var(--c-tertiary-2)',
    bg: '#F4DDA8',
  },
}

// ─────────────────────────────────────────────────────────────
// Frame — top-level shell with sage liseré
// ─────────────────────────────────────────────────────────────
export const CFrame: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({
  children,
  dark = false,
}) => (
  <div className={`c-app ${dark ? 'dark' : ''}`} data-theme={dark ? 'dark' : 'light'}>
    <div className="c-frame">{children}</div>
  </div>
)

// ─────────────────────────────────────────────────────────────
// Status bar — kept for visual parity with the prototype on phone widths
// ─────────────────────────────────────────────────────────────
export const StatusBar: React.FC<{ dark?: boolean; time?: string }> = ({
  dark = false,
  time = '9:41',
}) => {
  const c = dark ? '#fff' : '#000'
  return (
    <div className="c-status-bar" style={{ color: c }} aria-hidden="true">
      <span style={{ fontFamily: '-apple-system, system-ui', fontSize: 14, fontWeight: 600 }}>
        {time}
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <svg width="16" height="10" viewBox="0 0 19 12">
          <rect x="0" y="7.5" width="3.2" height="4.5" rx="0.7" fill={c} />
          <rect x="4.8" y="5" width="3.2" height="7" rx="0.7" fill={c} />
          <rect x="9.6" y="2.5" width="3.2" height="9.5" rx="0.7" fill={c} />
          <rect x="14.4" y="0" width="3.2" height="12" rx="0.7" fill={c} />
        </svg>
        <svg width="14" height="10" viewBox="0 0 17 12">
          <path
            d="M8.5 3.2C10.8 3.2 12.9 4.1 14.4 5.6L15.5 4.5C13.7 2.7 11.2 1.5 8.5 1.5C5.8 1.5 3.3 2.7 1.5 4.5L2.6 5.6C4.1 4.1 6.2 3.2 8.5 3.2Z"
            fill={c}
          />
          <path
            d="M8.5 6.8C9.9 6.8 11.1 7.3 12 8.2L13.1 7.1C11.8 5.9 10.2 5.1 8.5 5.1C6.8 5.1 5.2 5.9 3.9 7.1L5 8.2C5.9 7.3 7.1 6.8 8.5 6.8Z"
            fill={c}
          />
          <circle cx="8.5" cy="10.5" r="1.5" fill={c} />
        </svg>
        <svg width="22" height="10" viewBox="0 0 27 13">
          <rect
            x="0.5"
            y="0.5"
            width="23"
            height="12"
            rx="3.5"
            stroke={c}
            strokeOpacity="0.4"
            fill="none"
          />
          <rect x="2" y="2" width="18" height="9" rx="1.5" fill={c} />
          <path
            d="M25 4.5V8.5C25.8 8.2 26.5 7.2 26.5 6.5C26.5 5.8 25.8 4.8 25 4.5Z"
            fill={c}
            fillOpacity="0.4"
          />
        </svg>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Role badge
// ─────────────────────────────────────────────────────────────
export const RoleBadge: React.FC<{ role: Role; compact?: boolean }> = ({
  role,
  compact = false,
}) => {
  const r = ROLES[role]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: compact ? '2px 7px' : '3px 9px',
        borderRadius: 9999,
        background: r.bg,
        color: r.color,
        fontSize: 9.5,
        fontWeight: 600,
        letterSpacing: 0.08,
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{ width: 5, height: 5, borderRadius: 999, background: r.color }}
        aria-hidden="true"
      />
      {compact ? r.short : r.label}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Parish chip
// ─────────────────────────────────────────────────────────────
export type ParishSlug = 'bethleem' | 'nde' | 'nde-short' | 'caissargues' | 'stpierre' | 'stcesaire'

const PARISH_MAP: Record<ParishSlug, { c: string; n: string }> = {
  bethleem: { c: 'var(--p-bethleem)', n: 'Bethléem' },
  nde: { c: 'var(--p-nde)', n: 'Notre-Dame des Enfants' },
  'nde-short': { c: 'var(--p-nde)', n: 'NDE' },
  caissargues: { c: 'var(--p-caissargues)', n: 'Caissargues' },
  stpierre: { c: 'var(--p-stpierre)', n: 'St-Pierre' },
  stcesaire: { c: 'var(--p-stcesaire)', n: 'St-Césaire' },
}

export const ParishChip: React.FC<{ slug: ParishSlug; small?: boolean }> = ({
  slug,
  small = false,
}) => {
  const p = PARISH_MAP[slug]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: small ? '1px 7px' : '2px 9px',
        borderRadius: 9999,
        background: `${p.c}1F`,
        color: p.c,
        fontSize: small ? 9.5 : 10.5,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: small ? 5 : 6,
          height: small ? 5 : 6,
          borderRadius: 999,
          background: p.c,
        }}
        aria-hidden="true"
      />
      {p.n}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Status chip — workflow state
// ─────────────────────────────────────────────────────────────
export type Status = 'draft' | 'pending' | 'published' | 'rejected' | 'scheduled' | 'archived'

const STATUS_MAP: Record<Status, { bg: string; fg: string; dot: string; l: string }> = {
  draft: {
    bg: 'var(--c-bg-2)',
    fg: 'var(--c-text-muted)',
    dot: 'var(--c-text-muted)',
    l: 'Brouillon',
  },
  pending: {
    bg: '#F4DDA8',
    fg: '#7A5A1A',
    dot: 'var(--c-tertiary-2)',
    l: 'À valider',
  },
  published: {
    bg: 'var(--c-sage-soft)',
    fg: 'var(--c-primary)',
    dot: 'var(--c-sage)',
    l: 'Publié',
  },
  rejected: {
    bg: 'var(--c-warning-bg)',
    fg: 'var(--c-warning)',
    dot: 'var(--c-warning)',
    l: 'Refusé',
  },
  scheduled: {
    bg: 'var(--c-or-soft)',
    fg: 'var(--c-or-deep)',
    dot: 'var(--c-or)',
    l: 'Programmé',
  },
  archived: {
    bg: 'var(--c-bg-2)',
    fg: 'var(--c-text-mute2)',
    dot: 'var(--c-text-mute2)',
    l: 'Archivé',
  },
}

export const StatusChip: React.FC<{ status: Status }> = ({ status }) => {
  const s = STATUS_MAP[status]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '2px 8px',
        borderRadius: 9999,
        background: s.bg,
        color: s.fg,
        fontSize: 10,
        fontWeight: 600,
        letterSpacing: 0.04,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{ width: 6, height: 6, borderRadius: 999, background: s.dot }}
        aria-hidden="true"
      />
      {s.l}
    </span>
  )
}

// ─────────────────────────────────────────────────────────────
// Display title
// ─────────────────────────────────────────────────────────────
export const Display: React.FC<{
  children: React.ReactNode
  size?: number
  color?: string
  italic?: boolean
  weight?: number
  as?: 'h1' | 'h2' | 'h3'
}> = ({
  children,
  size = 28,
  color = 'var(--c-text)',
  italic = false,
  weight = 600,
  as = 'h1',
}) => {
  const Tag = as
  return (
    <Tag
      style={{
        fontFamily: 'var(--ff-display)',
        fontSize: size,
        fontWeight: weight,
        lineHeight: 1.1,
        letterSpacing: '-0.02em',
        color,
        margin: 0,
        fontStyle: italic ? 'italic' : 'normal',
      }}
    >
      {children}
    </Tag>
  )
}

// ─────────────────────────────────────────────────────────────
// Avatar — initials with deterministic palette color
// ─────────────────────────────────────────────────────────────
export const Avatar: React.FC<{
  name: string
  size?: number
  color?: string
  src?: string
}> = ({ name, size = 36, color, src }) => {
  const init = name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const palette = [
    'var(--p-bethleem)',
    'var(--p-nde)',
    'var(--p-caissargues)',
    'var(--p-stpierre)',
    'var(--p-stcesaire)',
    'var(--c-tertiary)',
  ]
  const hash = name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const bg = color ?? palette[hash % palette.length]
  return (
    <div
      aria-label={name}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: src ? '#eee' : bg,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.38,
        fontWeight: 600,
        letterSpacing: 0.4,
        flexShrink: 0,
        overflow: 'hidden',
        backgroundImage: src ? `url(${src})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {!src ? init : null}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Section heading
// ─────────────────────────────────────────────────────────────
export const CSecH: React.FC<{ title: string; action?: React.ReactNode }> = ({ title, action }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      padding: '20px 16px 10px',
    }}
  >
    <h2
      style={{
        fontFamily: 'var(--ff-display)',
        fontSize: 18,
        fontWeight: 500,
        letterSpacing: '-0.01em',
        margin: 0,
      }}
    >
      {title}
    </h2>
    {action ? (
      <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--c-primary)' }}>{action}</div>
    ) : null}
  </div>
)

// ─────────────────────────────────────────────────────────────
// KPI tile
// ─────────────────────────────────────────────────────────────
export const KpiTile: React.FC<{
  label: string
  value: string
  sub?: string
  accent?: string
  bg?: string
}> = ({ label, value, sub, accent = 'var(--c-primary)', bg = 'var(--c-surface)' }) => (
  <div
    style={{
      padding: 14,
      background: bg,
      border: '1px solid var(--c-border)',
      borderRadius: 12,
      minWidth: 0,
    }}
  >
    <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
      {label}
    </div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
      <span
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 30,
          fontWeight: 500,
          color: accent,
          lineHeight: 1,
        }}
      >
        {value}
      </span>
      {sub ? <span style={{ fontSize: 11, color: 'var(--c-text-muted)' }}>{sub}</span> : null}
    </div>
  </div>
)

// ─────────────────────────────────────────────────────────────
// Field — input wrapper
// ─────────────────────────────────────────────────────────────
export const Field: React.FC<{
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode
}> = ({ label, hint, error, required, children }) => (
  <div style={{ marginBottom: 14 }}>
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        marginBottom: 6,
        alignItems: 'center',
      }}
    >
      <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--c-text)' }}>
        {label}
        {required ? <span style={{ color: 'var(--c-warning)', marginLeft: 4 }}>*</span> : null}
      </span>
      {hint ? <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{hint}</span> : null}
    </div>
    {children}
    {error ? (
      <div
        style={{
          fontSize: 10.5,
          color: 'var(--c-warning)',
          marginTop: 5,
          display: 'inline-flex',
          gap: 4,
          alignItems: 'center',
        }}
      >
        <I.warning size={11} /> {error}
      </div>
    ) : null}
  </div>
)

// ─────────────────────────────────────────────────────────────
// Saved banner
// ─────────────────────────────────────────────────────────────
export const SavedBanner: React.FC<{ text?: string; action?: React.ReactNode }> = ({
  text = 'Enregistré il y a 5 s',
  action,
}) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 6,
      padding: '4px 10px',
      borderRadius: 9999,
      background: 'var(--c-sage-soft)',
      color: 'var(--c-primary)',
      fontSize: 10.5,
      fontWeight: 500,
    }}
  >
    <I.check size={12} /> {text}
    {action ? <span style={{ marginLeft: 6, textDecoration: 'underline' }}>{action}</span> : null}
  </span>
)

// ─────────────────────────────────────────────────────────────
// Sticky bar
// ─────────────────────────────────────────────────────────────
export const StickyBar: React.FC<{
  left?: React.ReactNode
  center?: React.ReactNode
  right?: React.ReactNode
}> = ({ left, center, right }) => (
  <div className="c-sticky-bar">
    {left}
    {center ? (
      <div style={{ flex: 1, textAlign: 'center', fontSize: 10.5, color: 'var(--c-text-muted)' }}>
        {center}
      </div>
    ) : (
      <div style={{ flex: 1 }} />
    )}
    {right}
  </div>
)

// ─────────────────────────────────────────────────────────────
// FAB — role-aware quick create button
// ─────────────────────────────────────────────────────────────
export const CFab: React.FC<{ label?: string; bottom?: number; href?: string }> = ({
  label = 'Créer',
  bottom = 90,
  href,
}) => {
  const inner = (
    <>
      <I.plus size={18} />
      {label}
    </>
  )
  const style: React.CSSProperties = {
    position: 'absolute',
    right: 18,
    bottom,
    height: 52,
    padding: '0 20px 0 18px',
    borderRadius: 9999,
    background: 'var(--c-primary)',
    color: '#F4EFE7',
    border: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    boxShadow: '0 12px 32px -8px rgba(28,50,45,0.45)',
    fontSize: 12.5,
    fontWeight: 600,
    letterSpacing: 0.06,
    textTransform: 'uppercase',
    cursor: 'pointer',
    zIndex: 15,
    textDecoration: 'none',
  }
  if (href) {
    return (
      <Link href={href} style={style}>
        {inner}
      </Link>
    )
  }
  return (
    <button type="button" style={style}>
      {inner}
    </button>
  )
}

// ─────────────────────────────────────────────────────────────
// Top bar — wordmark + role + bell + avatar OR back + title
// ─────────────────────────────────────────────────────────────
export const CTopBar: React.FC<{
  role?: Role
  title?: string
  subtitle?: string
  back?: boolean | string
  badge?: number
  action?: React.ReactNode
}> = ({ role = 'pretre', title, subtitle, back = false, badge = 0, action }) => {
  const backHref = typeof back === 'string' ? back : '..'
  return (
    <div
      style={{
        padding: '8px 14px 10px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
      }}
    >
      {back ? (
        <Link
          href={backHref}
          aria-label="Retour"
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            border: '1px solid var(--c-border)',
            background: 'var(--c-surface)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--c-primary)',
            cursor: 'pointer',
            textDecoration: 'none',
          }}
        >
          <I.chevronLeft size={18} />
        </Link>
      ) : (
        <Link
          href="/c"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'var(--c-primary)',
              display: 'grid',
              placeItems: 'center',
              color: '#F4EFE7',
              fontFamily: 'var(--ff-display)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            N
          </div>
          <div style={{ lineHeight: 1, fontFamily: 'var(--ff-display)' }}>
            <div style={{ fontSize: 13, fontWeight: 600 }}>Nîmes Sud-Ouest</div>
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 600,
                letterSpacing: 0.16,
                textTransform: 'uppercase',
                color: 'var(--c-primary)',
                fontFamily: 'var(--ff-body)',
                marginTop: 1,
              }}
            >
              Espace contributeur
            </div>
          </div>
        </Link>
      )}

      {back && title ? (
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 17,
              fontWeight: 500,
              lineHeight: 1.1,
              letterSpacing: '-0.01em',
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 2 }}>
              {subtitle}
            </div>
          ) : null}
        </div>
      ) : null}
      {!back ? <div style={{ flex: 1 }} /> : null}

      {action ?? (
        <>
          <Link
            href="/c/notifications"
            aria-label="Notifications"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
              position: 'relative',
              textDecoration: 'none',
            }}
          >
            <I.bell size={17} />
            {badge > 0 ? (
              <span
                style={{
                  position: 'absolute',
                  top: 6,
                  right: 7,
                  minWidth: 14,
                  height: 14,
                  padding: '0 3px',
                  borderRadius: 999,
                  background: 'var(--c-or)',
                  color: '#fff',
                  fontSize: 9,
                  fontWeight: 700,
                  display: 'grid',
                  placeItems: 'center',
                  border: '1.5px solid var(--c-surface)',
                }}
              >
                {badge > 9 ? '9+' : badge}
              </span>
            ) : null}
          </Link>
          <Link
            href="/c/compte"
            aria-label="Mon compte"
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              background: ROLES[role].color,
              border: '1.5px solid var(--c-surface)',
              boxShadow: '0 0 0 1px var(--c-border)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              textDecoration: 'none',
            }}
          >
            {role === 'pretre'
              ? 'OM'
              : role === 'super'
                ? 'YV'
                : role === 'moderateur'
                  ? 'SA'
                  : 'CR'}
          </Link>
        </>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// Bottom nav — 4 tabs, adapts to role
// ─────────────────────────────────────────────────────────────
interface Tab {
  id: string
  label: string
  icon: IconName
  href: string
}
type BadgeMap = Partial<Record<string, number>>

export const CNavbar: React.FC<{
  active: string
  role?: Role
  badge?: BadgeMap
}> = ({ active, role = 'pretre', badge = {} }) => {
  let thirdTab: Tab
  if (role === 'moderateur' || role === 'super') {
    thirdTab = { id: 'moderation', label: 'Modération', icon: 'shield', href: '/c/moderation' }
  } else if (role === 'pretre') {
    thirdTab = { id: 'equipe', label: 'Équipe', icon: 'people', href: '/c/equipe' }
  } else {
    thirdTab = { id: 'groupes', label: 'Groupes', icon: 'people', href: '/c/groupes' }
  }
  const tabs: Tab[] = [
    { id: 'accueil', label: 'Accueil', icon: 'home', href: '/c' },
    { id: 'contenu', label: 'Contenu', icon: 'mega', href: '/c/annonces' },
    thirdTab,
    { id: 'plus', label: 'Plus', icon: 'grid', href: '/c/plus' },
  ]
  return (
    <nav className="c-navbar" aria-label="Navigation principale">
      {tabs.map((t) => {
        const Icon = I[t.icon]
        const isActive = active === t.id
        const b = badge[t.id] ?? 0
        return (
          <Link key={t.id} href={t.href} className={`tab ${isActive ? 'active' : ''}`}>
            {isActive ? <span className="pill-bg" /> : null}
            <div style={{ position: 'relative' }}>
              <Icon size={21} fill={isActive} />
              {b > 0 ? <span className="badge-count">{b > 99 ? '99+' : b}</span> : null}
            </div>
            <span>{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

// ─────────────────────────────────────────────────────────────
// Logo — uses contributor PWA icon
// ─────────────────────────────────────────────────────────────
export const CLogo: React.FC<{ size?: number }> = ({ size = 56 }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src="/icons/icon-source-contributeur-1024.png"
    width={size}
    height={size}
    alt="Espace contributeur — Diocèse de Nîmes"
    style={{
      display: 'block',
      objectFit: 'contain',
      borderRadius: size * 0.22,
    }}
  />
)
