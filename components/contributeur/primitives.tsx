'use client'

import Link from 'next/link'
import * as React from 'react'

import { I, type IconName } from './icons'

// ─────────────────────────────────────────────────────────────
// Roles
// ─────────────────────────────────────────────────────────────
export type Role = 'pretre' | 'contributeur' | 'moderateur' | 'super'

export const ROLES: Record<Role, { label: string; short: string; color: string; bg: string }> = {
  pretre: {
    label: 'Prêtre',
    short: 'Prêtre',
    color: 'var(--c-tertiary)',
    bg: 'var(--pastel-amber)',
  },
  contributeur: {
    label: 'Contributeur',
    short: 'Contrib.',
    color: 'var(--p-nde)',
    bg: 'var(--pastel-blue)',
  },
  moderateur: {
    label: 'Modérateur',
    short: 'Modéra.',
    color: 'var(--lit-rose)',
    bg: 'var(--pastel-rose)',
  },
  super: {
    label: 'Super-admin',
    short: 'Super-admin',
    color: 'var(--c-primary)',
    bg: 'var(--c-bg-2)',
  },
}

// ─────────────────────────────────────────────────────────────
// Frame — top-level shell (v3 : blanc pur, pas de liseré)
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
// Status bar — déprécié v3 (plus de fausse status bar iOS).
// Conservé pour compat : ne rend rien.
// ─────────────────────────────────────────────────────────────
export const StatusBar: React.FC<{ dark?: boolean; time?: string }> = () => null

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
    bg: 'var(--pastel-amber)',
    fg: 'var(--c-tertiary)',
    dot: 'var(--c-tertiary-2)',
    l: 'À valider',
  },
  published: {
    bg: 'var(--c-success-bg)',
    fg: 'var(--c-success)',
    dot: 'var(--c-success)',
    l: 'Publié',
  },
  rejected: {
    bg: 'var(--c-warning-bg)',
    fg: 'var(--c-warning)',
    dot: 'var(--c-warning)',
    l: 'Refusé',
  },
  scheduled: {
    bg: 'var(--pastel-blue)',
    fg: 'var(--p-nde)',
    dot: 'var(--p-nde)',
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
        fontFamily: italic ? 'var(--ff-accent)' : 'var(--ff-display)',
        fontSize: size,
        fontWeight: italic ? 400 : weight,
        lineHeight: 1.08,
        letterSpacing: italic ? '-0.01em' : '-0.03em',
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
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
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
//
// A11y (M7) : le label est associé programmatiquement au contrôle.
// Deux modes :
//  - children render-prop : reçoit { id, labelId, errorId } — le contrôle
//    pose `id={id}` (label htmlFor) ou `aria-labelledby={labelId}` pour les
//    groupes de chips, et `aria-describedby={errorId}` pour l'erreur.
//  - children ReactNode (legacy) : si l'enfant est un élément unique sans id,
//    il est cloné avec `id` + `aria-describedby` pour relier le label.
// ─────────────────────────────────────────────────────────────
export interface FieldA11y {
  /** À poser sur le contrôle (le label pointe dessus via htmlFor). */
  id: string
  /** À référencer en aria-labelledby pour les groupes (chips, switch). */
  labelId: string
  /** À référencer en aria-describedby quand une erreur est affichée. */
  errorId?: string
}

export const Field: React.FC<{
  label: string
  hint?: string
  error?: string
  required?: boolean
  children: React.ReactNode | ((a11y: FieldA11y) => React.ReactNode)
}> = ({ label, hint, error, required, children }) => {
  const uid = React.useId()
  const id = `field-${uid}`
  const labelId = `${id}-label`
  const errorId = error ? `${id}-error` : undefined

  let content: React.ReactNode
  if (typeof children === 'function') {
    content = children({ id, labelId, errorId })
  } else if (
    React.isValidElement<{ id?: string; 'aria-describedby'?: string }>(children) &&
    !children.props.id
  ) {
    content = React.cloneElement(children, { id, 'aria-describedby': errorId })
  } else {
    content = children
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 6,
          alignItems: 'center',
        }}
      >
        <label
          id={labelId}
          htmlFor={id}
          style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--c-text)' }}
        >
          {label}
          {required ? (
            <span aria-hidden="true" style={{ color: 'var(--c-warning)', marginLeft: 4 }}>
              *
            </span>
          ) : null}
        </label>
        {hint ? <span style={{ fontSize: 10, color: 'var(--c-text-muted)' }}>{hint}</span> : null}
      </div>
      {content}
      {error ? (
        <div
          id={errorId}
          role="alert"
          style={{
            fontSize: 10.5,
            color: 'var(--c-warning)',
            marginTop: 5,
            display: 'inline-flex',
            gap: 4,
            alignItems: 'center',
          }}
        >
          <I.warning size={11} aria-hidden="true" /> {error}
        </div>
      ) : null}
    </div>
  )
}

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
    <div className="c-topbar">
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
            color: 'var(--c-text)',
            cursor: 'pointer',
            textDecoration: 'none',
            flexShrink: 0,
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
            gap: 9,
            textDecoration: 'none',
            color: 'inherit',
          }}
        >
          <CLogo size={36} />
          <div style={{ lineHeight: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em' }}>
              Nîmes Sud-Ouest
            </div>
            <div
              style={{
                fontSize: 9.5,
                fontWeight: 600,
                letterSpacing: 0.14,
                textTransform: 'uppercase',
                color: 'var(--c-text-muted)',
                marginTop: 2,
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
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: '-0.02em',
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
            href="/c/alertes"
            aria-label="Alertes"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-text)',
              position: 'relative',
              textDecoration: 'none',
              flexShrink: 0,
            }}
          >
            <I.bell size={17} />
            {badge > 0 ? (
              <span
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 6,
                  minWidth: 14,
                  height: 14,
                  padding: '0 3px',
                  borderRadius: 999,
                  background: 'var(--c-warning-fill)',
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
            href="/c/profil"
            aria-label="Mon profil"
            style={{
              width: 36,
              height: 36,
              borderRadius: 999,
              background: 'var(--c-primary)',
              border: '1.5px solid var(--c-surface)',
              boxShadow: '0 0 0 1px var(--c-border)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 700,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              textDecoration: 'none',
              flexShrink: 0,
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
// Dock flottant pilule (v3) — 4 onglets + bouton Publier central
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
  let roleTab: Tab
  if (role === 'moderateur' || role === 'super' || role === 'pretre') {
    roleTab = { id: 'moderation', label: 'Modération', icon: 'shield', href: '/c/moderation' }
  } else {
    roleTab = { id: 'equipe', label: 'Équipe', icon: 'people', href: '/c/equipe' }
  }
  const left: Tab[] = [
    { id: 'accueil', label: 'Accueil', icon: 'home', href: '/c' },
    { id: 'contenu', label: 'Contenu', icon: 'grid', href: '/c/contenu' },
  ]
  const right: Tab[] = [roleTab, { id: 'profil', label: 'Profil', icon: 'user', href: '/c/profil' }]

  const renderTab = (t: Tab) => {
    const Icon = I[t.icon]
    const isActive = active === t.id
    const b = badge[t.id] ?? 0
    return (
      <Link
        key={t.id}
        href={t.href}
        className={`tab ${isActive ? 'active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
      >
        {isActive ? <span className="pill-bg" aria-hidden="true" /> : null}
        <div style={{ position: 'relative' }}>
          <Icon size={21} fill={isActive} />
          {b > 0 ? <span className="badge-count">{b > 99 ? '99+' : b}</span> : null}
        </div>
        <span>{t.label}</span>
      </Link>
    )
  }

  return (
    <nav className="c-navbar" aria-label="Navigation principale">
      {left.map(renderTab)}
      <Link
        href={active === 'publier' ? '/c' : '/c/publier'}
        className={`tab-publish ${active === 'publier' ? 'is-open' : ''}`}
        aria-label={active === 'publier' ? 'Fermer et revenir à l’accueil' : 'Publier'}
      >
        <I.plus size={24} />
      </Link>
      {right.map(renderTab)}
    </nav>
  )
}

// ─────────────────────────────────────────────────────────────
// Logo — uses contributor PWA icon
// ─────────────────────────────────────────────────────────────
export const CLogo: React.FC<{ size?: number }> = ({ size = 56 }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src="/icons/icon-contributeur-72.webp"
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
