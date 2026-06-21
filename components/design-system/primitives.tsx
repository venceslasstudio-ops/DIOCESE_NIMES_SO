// NOTE: No 'use client' — these primitives are pure render (no hooks, no
// event handlers). Removing 'use client' allows Server Components to use
// dotted JSX like <I.search /> without hitting Next.js client-reference
// resolution issues where the imported `I` object becomes a proxy and
// property access returns undefined.

import Image from 'next/image'
import type { CSSProperties, ReactNode } from 'react'

// ─────────────────────────────────────────────────────────────
// Icons — single-source, 24px viewBox, stroke=currentColor
// ─────────────────────────────────────────────────────────────

interface IconProps {
  size?: number
  fill?: boolean
  color?: string
  style?: CSSProperties
  strokeWidth?: number
}

const mkIcon = (paths: ReactNode, defaultSw = 1.6) => {
  const Icon = ({ size = 22, fill = false, color, style, strokeWidth }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={{ flexShrink: 0, color: color ?? 'currentColor', ...style }}
      fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'}
      strokeWidth={strokeWidth ?? defaultSw}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths}
    </svg>
  )
  return Icon
}

export const I = {
  home: mkIcon(<path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-3v-7H8v7H5a2 2 0 0 1-2-2z" />),
  candle: mkIcon(
    <>
      <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
      <rect x="9" y="9" width="6" height="11" rx="1" />
      <path d="M9 14h6" />
    </>,
  ),
  people: mkIcon(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 21c0-3.5 2.7-6 6-6s6 2.5 6 6" />
      <circle cx="17" cy="9" r="3" />
      <path d="M16 15c2.8 0 5 2 5 5" />
    </>,
  ),
  bell: mkIcon(
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>,
  ),
  gear: mkIcon(
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>,
  ),
  search: mkIcon(
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>,
  ),
  chevronRight: mkIcon(<path d="m9 6 6 6-6 6" />),
  chevronLeft: mkIcon(<path d="m15 6-6 6 6 6" />),
  chevronDown: mkIcon(<path d="m6 9 6 6 6-6" />),
  arrowRight: mkIcon(<path d="M5 12h14m-6-6 6 6-6 6" />),
  arrowLeft: mkIcon(<path d="M19 12H5m6-6-6 6 6 6" />),
  plus: mkIcon(<path d="M12 5v14M5 12h14" />),
  close: mkIcon(<path d="M18 6 6 18M6 6l12 12" />),
  check: mkIcon(<path d="M5 12.5 9.5 17 19 7" />),
  calendar: mkIcon(
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </>,
  ),
  mapPin: mkIcon(
    <>
      <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>,
  ),
  clock: mkIcon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>,
  ),
  heart: mkIcon(<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />),
  dove: mkIcon(
    <>
      <path d="M3 14c2-1 4-1 6 0 1.5 1 2 3 4 3s4-1.5 5-3.5c.5-1 1-2.5 3-2.5-1.5-2-4-3-6.5-2.5-1 .2-1.5 1-2.5 1-1.5 0-3-1.5-4.5-1-1.5.5-3 2-4.5 5z" />
      <path d="M6 14l-2 6" />
    </>,
  ),
  cross: mkIcon(<path d="M12 2v20M5 9h14" />),
  book: mkIcon(
    <>
      <path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z" />
      <path d="M20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z" />
    </>,
  ),
  mic: mkIcon(
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>,
  ),
  send: mkIcon(<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />),
  image: mkIcon(
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="m3 17 5-5 4 4 3-3 6 6" />
    </>,
  ),
  share: mkIcon(
    <>
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="m9 11 6-3.5M9 13l6 3.5" />
    </>,
  ),
  eye: mkIcon(
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="2.5" />
    </>,
  ),
  eyeOff: mkIcon(
    <>
      <path d="M5 5l14 14M10 10a3 3 0 0 0 4 4M9.5 5.6A11 11 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 4m-3.5 2.4A11 11 0 0 1 12 19c-6 0-10-7-10-7a18 18 0 0 1 4-5" />
    </>,
  ),
  moon: mkIcon(<path d="M20 14.5A8 8 0 1 1 9.5 4a6 6 0 0 0 10.5 10.5z" />),
  sun: mkIcon(
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2m-2.8-7.2-1.4 1.4M6.2 17.8l-1.4 1.4M4.8 4.8l1.4 1.4m11.6 11.6 1.4 1.4" />
    </>,
  ),
  user: mkIcon(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </>,
  ),
  lock: mkIcon(
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>,
  ),
  mail: mkIcon(
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>,
  ),
  phone: mkIcon(
    <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />,
  ),
  chat: mkIcon(<path d="M3 12a8 8 0 0 1 16 0 8 8 0 0 1-12 7l-4 1 1-3.5A8 8 0 0 1 3 12z" />),
  chatBubble: mkIcon(<path d="M21 12a8 8 0 0 1-12 7l-5 1 1.5-4.5A8 8 0 1 1 21 12z" />),
  handHeart: mkIcon(
    <>
      <path d="M3 12.5c2-2 3.5-3.5 5.5-3.5s3 1.5 3 3.5-1.5 4-3 5l-3 3-3-3a3 3 0 0 1 .5-5z" />
      <path d="M14 6c.5-1 1.5-2 3-2 1.6 0 3 1.4 3 3 0 2-2 4-4 5" />
    </>,
  ),
  briefcase: mkIcon(
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" />
    </>,
  ),
  mega: mkIcon(<path d="M3 11v2a2 2 0 0 0 2 2h4l8 5V4l-8 5H5a2 2 0 0 0-2 2z" />),
  star: mkIcon(<path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" />),
  flag: mkIcon(<path d="M5 3v18M5 4h12l-2 4 2 4H5" />),
  shield: mkIcon(<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" />),
  palette: mkIcon(
    <>
      <path d="M12 3a9 9 0 0 0 0 18 2 2 0 0 0 2-2 1.5 1.5 0 0 1 1.5-1.5h2A3.5 3.5 0 0 0 21 14a9 9 0 0 0-9-11z" />
      <circle cx="7.5" cy="11" r="1.2" fill="currentColor" />
      <circle cx="9.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="14.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="17" cy="11" r="1.2" fill="currentColor" />
    </>,
  ),
  logout: mkIcon(
    <path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M10 12h11m0 0-3-3m3 3-3 3" />,
  ),
  upload: mkIcon(<path d="M12 16V4m0 0-4 4m4-4 4 4M4 20h16" />),
  download: mkIcon(<path d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16" />),
  play: mkIcon(<path d="M6 4v16l14-8z" />, 1.4),
  pause: mkIcon(
    <>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </>,
  ),
  headphones: mkIcon(
    <path d="M4 14v3a2 2 0 0 0 2 2h2v-7H6a2 2 0 0 0-2 2zM20 14v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2zM4 14a8 8 0 0 1 16 0" />,
  ),
  water: mkIcon(<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />),
  rings: mkIcon(
    <>
      <circle cx="9" cy="14" r="6" />
      <circle cx="15" cy="14" r="6" />
      <path d="M9 8c-.5-1.5-2-3-2-5h4M15 8c.5-1.5 2-3 2-5h-4" />
    </>,
  ),
  flame: mkIcon(<path d="M12 3s6 5 6 11a6 6 0 0 1-12 0c0-2 1-3 1-5 1.5 1.5 3 2 3 2s-1-3 2-8z" />),
  door: mkIcon(<path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M4 21h16M14 12v.5" />),
  bread: mkIcon(
    <path d="M5 11a7 7 0 0 1 14 0c1 0 2 1 2 2.5s-1 2.5-2 2.5v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3c-1 0-2-1-2-2.5S4 11 5 11z" />,
  ),
  warning: mkIcon(<path d="M12 3 2 20h20zM12 10v5M12 18v.5" />),
  info: mkIcon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v.5M12 11v6" />
    </>,
  ),
  refresh: mkIcon(<path d="M20 4v6h-6M4 20v-6h6M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4" />),
  sparkles: mkIcon(
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4m-2.5-6.5L16 8m-8 8-2.5 2.5M5.5 5.5 8 8m8 8 2.5 2.5" />,
  ),
  filter: mkIcon(<path d="M3 5h18l-7 9v6l-4-2v-4z" />),
  grid: mkIcon(
    <>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="3" width="8" height="8" rx="1" />
      <rect x="3" y="13" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
    </>,
  ),
  list: mkIcon(
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </>,
  ),
  kebab: mkIcon(
    <>
      <circle cx="12" cy="5" r="1.5" fill="currentColor" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </>,
  ),
  wifiOff: mkIcon(
    <>
      <path d="M1 1l22 22M8.5 16.5a5 5 0 0 1 7 0M5 12.6a10 10 0 0 1 4-2.5M2 8.8a15 15 0 0 1 5-3M22 8.8A15 15 0 0 0 12 5" />
      <circle cx="12" cy="20" r="1" fill="currentColor" />
    </>,
  ),
  drop: mkIcon(<path d="M12 3s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13z" />),
  verified: mkIcon(
    <>
      <path d="m12 3 2.4 1.8 3 .2.2 3L19.4 10 17.6 12.4l.2 3-3 .2L12 17.4 9.6 15.6l-3-.2-.2-3L4.6 10l1.8-2.4-.2-3 3-.2z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>,
  ),
  ban: mkIcon(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m5.5 5.5 13 13" />
    </>,
  ),
}

// Tag icons with displayName for React DevTools
for (const [key, Component] of Object.entries(I)) {
  ;(Component as { displayName?: string }).displayName = `Icon(${key})`
}

// Aliases (camelCase exports + back-compat names referenced in screens)
export const ChevLeft = I.chevronLeft
export const ChevRight = I.chevronRight
export const ChevDown = I.chevronDown
export const ArrLeft = I.arrowLeft
export const ArrRight = I.arrowRight
export const ChatBubble = I.chatBubble
export const MapPin = I.mapPin
export const HandHeart = I.handHeart
export const EyeOff = I.eyeOff
export const WifiOff = I.wifiOff

// Per-icon named exports for cross-boundary usage from Server Components.
// Dotted JSX (<I.search />) does NOT work when `I` is imported across a
// 'use client' boundary: the imported value is a client reference proxy
// and property access returns undefined. Use these named exports instead.
export const IconHome = I.home
export const IconCandle = I.candle
export const IconPeople = I.people
export const IconBell = I.bell
export const IconGear = I.gear
export const IconSearch = I.search
export const IconCalendar = I.calendar
export const IconClock = I.clock
export const IconHeart = I.heart
export const IconDove = I.dove
export const IconCross = I.cross
export const IconBook = I.book
export const IconMic = I.mic
export const IconSend = I.send
export const IconImage = I.image
export const IconShare = I.share
export const IconEye = I.eye
export const IconMoon = I.moon
export const IconSun = I.sun
export const IconUser = I.user
export const IconLock = I.lock
export const IconMail = I.mail
export const IconPhone = I.phone
export const IconChat = I.chat
export const IconBriefcase = I.briefcase
export const IconMega = I.mega
export const IconStar = I.star
export const IconFlag = I.flag
export const IconShield = I.shield
export const IconPalette = I.palette
export const IconLogout = I.logout
export const IconUpload = I.upload
export const IconDownload = I.download
export const IconPlay = I.play
export const IconPause = I.pause
export const IconHeadphones = I.headphones
export const IconWater = I.water
export const IconRings = I.rings
export const IconFlame = I.flame
export const IconDoor = I.door
export const IconBread = I.bread
export const IconWarning = I.warning
export const IconInfo = I.info
export const IconRefresh = I.refresh
export const IconSparkles = I.sparkles
export const IconFilter = I.filter
export const IconGrid = I.grid
export const IconList = I.list
export const IconKebab = I.kebab
export const IconDrop = I.drop
export const IconVerified = I.verified
export const IconBan = I.ban
export const IconPlus = I.plus
export const IconClose = I.close
export const IconCheck = I.check

// ─────────────────────────────────────────────────────────────
// Branded logo (real diocese assets)
// ─────────────────────────────────────────────────────────────
export const Logo = ({
  size = 32,
  variant = 'cercle',
}: {
  size?: number
  variant?: 'cercle' | 'square'
}) => {
  const src =
    variant === 'cercle' ? '/branding/logo-cercle.png' : '/branding/logo-square-transparent.png'
  return (
    <Image
      src={src}
      width={size}
      height={size}
      alt="Diocèse de Nîmes"
      style={{ display: 'block', objectFit: 'contain' }}
      priority
      // Asset statique léger : on sert directement le PNG (CDN statique fiable)
      // au lieu de passer par l'optimiseur Vercel — moins de latence, pas de
      // requête avortable pendant les redirections d'auth, pas de quota Hobby.
      unoptimized
    />
  )
}
Logo.displayName = 'Logo'

/**
 * Wordmark — ligne éditoriale "Nîmes Sud-Ouest" en Inter display 600,
 * précédée de l'eyebrow "Ensemble paroissial" (le seul eyebrow autorisé sur
 * l'écran d'accueil, DESIGN.md A11). Le Logo SVG reste disponible via
 * `<Logo>` pour les usages mark (favicon, OG, install prompt).
 */
export const Wordmark = ({ color = 'var(--c-primary)' }: { color?: string }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
    <span
      style={{
        fontFamily: 'var(--ff-ui)',
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        color: 'var(--c-secondary)',
      }}
    >
      Ensemble paroissial
    </span>
    <span
      style={{
        fontFamily: 'var(--ff-display)',
        fontWeight: 600,
        fontSize: 24,
        lineHeight: 1.0,
        letterSpacing: '-0.025em',
        color,
      }}
    >
      Nîmes Sud-Ouest
    </span>
  </div>
)
Wordmark.displayName = 'Wordmark'

// ─────────────────────────────────────────────────────────────
// Status bar — iOS-style
// ─────────────────────────────────────────────────────────────
export const StatusBar = ({ dark = false, time = '9:41' }: { dark?: boolean; time?: string }) => {
  const c = dark ? '#fff' : '#000'
  return (
    <div className="status-bar" style={{ color: c }}>
      <span
        style={{
          fontFamily: '-apple-system, system-ui',
          fontSize: 14,
          fontWeight: 600,
        }}
      >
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
StatusBar.displayName = 'StatusBar'

// ─────────────────────────────────────────────────────────────
// Parish selector sub-bar
// ─────────────────────────────────────────────────────────────
export interface Parish {
  slug: string
  nom: string
  couleur: string
}

export const PARISHES: Parish[] = [
  { slug: 'toutes', nom: 'Toutes', couleur: 'var(--c-secondary)' },
  { slug: 'bethleem', nom: 'Bethléem', couleur: 'var(--p-bethleem)' },
  { slug: 'nde', nom: 'NDE', couleur: 'var(--p-nde)' },
  { slug: 'caissargues', nom: 'Caissargues', couleur: 'var(--p-caissargues)' },
  { slug: 'stpierre', nom: 'St-Pierre', couleur: 'var(--p-stpierre)' },
  { slug: 'stcesaire', nom: 'St-Césaire', couleur: 'var(--p-stcesaire)' },
]

export const ParishBar = ({
  active = 'toutes',
  list = PARISHES,
}: {
  active?: string
  list?: Parish[]
}) => (
  <div className="parish-bar" role="tablist">
    {list.map((p) => (
      <button
        key={p.slug}
        className={`parish-pill ${p.slug === active ? 'active' : ''}`}
        role="tab"
        aria-selected={p.slug === active}
      >
        <span className="dot" style={{ background: p.couleur }} />
        {p.nom}
      </button>
    ))}
  </div>
)
ParishBar.displayName = 'ParishBar'

// ─────────────────────────────────────────────────────────────
// Bottom navbar (5 tabs)
// ─────────────────────────────────────────────────────────────
export type NavTab = 'home' | 'prier' | 'communaute' | 'notifs' | 'parametres'

export const Navbar = ({
  active = 'home',
  badge = 0,
  dark = false,
}: {
  active?: NavTab
  badge?: number
  dark?: boolean
}) => {
  const tabs: { id: NavTab; label: string; icon: keyof typeof I }[] = [
    { id: 'home', label: 'Accueil', icon: 'home' },
    { id: 'prier', label: 'Prier', icon: 'candle' },
    { id: 'communaute', label: 'Communauté', icon: 'people' },
    { id: 'notifs', label: 'Notifications', icon: 'bell' },
    { id: 'parametres', label: 'Paramètres', icon: 'user' },
  ]
  return (
    <div className="navbar" style={dark ? { background: 'rgba(24,28,25,0.78)' } : undefined}>
      {tabs.map((t) => {
        const Icon = I[t.icon]
        const isActive = active === t.id
        return (
          <div key={t.id} className={`tab ${isActive ? 'active' : ''}`}>
            {isActive ? <span className="pill-bg" /> : null}
            <div style={{ position: 'relative' }}>
              <Icon size={22} fill={isActive} />
              {t.id === 'notifs' && badge > 0 ? (
                <span className="badge-count">{badge > 99 ? '99+' : badge}</span>
              ) : null}
            </div>
            <span>{t.label}</span>
          </div>
        )
      })}
    </div>
  )
}
Navbar.displayName = 'Navbar'

// ─────────────────────────────────────────────────────────────
// Top app bar
// ─────────────────────────────────────────────────────────────
export const AppBar = ({
  title,
  back = true,
  action,
  subtitle,
}: {
  title?: ReactNode
  back?: boolean
  action?: ReactNode
  subtitle?: ReactNode
}) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'flex-end',
      gap: 12,
      padding: '12px 16px 14px',
    }}
  >
    {back ? (
      <button
        type="button"
        style={{
          width: 36,
          height: 36,
          borderRadius: 18,
          border: 'none',
          background: 'transparent',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--c-text)',
          marginBottom: 4,
        }}
      >
        <ChevLeft size={22} />
      </button>
    ) : null}
    <div style={{ flex: 1, minWidth: 0 }}>
      <div
        style={{
          fontFamily: 'var(--ff-display)',
          fontSize: 'clamp(26px, 7vw, 32px)',
          fontWeight: 500,
          lineHeight: 1.0,
          letterSpacing: '-0.025em',
          color: 'var(--c-text)',
          textWrap: 'balance',
        }}
      >
        {title}
      </div>
      {subtitle ? (
        <div
          style={{
            fontSize: 13,
            color: 'var(--c-text-muted)',
            marginTop: 6,
            lineHeight: 1.5,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
    {action ? <div style={{ marginBottom: 4 }}>{action}</div> : null}
  </div>
)
AppBar.displayName = 'AppBar'

// ─────────────────────────────────────────────────────────────
// Frame — 360×780 phone-sized artboard
// ─────────────────────────────────────────────────────────────
export const Frame = ({
  children,
  dark = false,
  w = 360,
  h = 780,
}: {
  children: ReactNode
  dark?: boolean
  w?: number
  h?: number
}) => (
  <div
    className={`app ${dark ? 'dark' : ''}`}
    data-theme={dark ? 'dark' : 'light'}
    style={{
      width: w,
      height: h,
      position: 'relative',
      background: dark ? 'var(--c-bg-warm)' : 'var(--c-bg)',
      overflow: 'hidden',
    }}
  >
    {children}
  </div>
)
Frame.displayName = 'Frame'

/**
 * Section header — Playfair display h2, not the uppercase-tracked eyebrow
 * it used to be. Impeccable absolute ban: tiny tracked eyebrow above every
 * section is the saturated AI scaffold; one eyebrow per page is the budget,
 * section heads should be display headings.
 */
export const SectionHead = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      padding: '28px 16px 10px',
      gap: 12,
    }}
  >
    <h2
      style={{
        fontFamily: 'var(--ff-display)',
        fontSize: 22,
        fontWeight: 500,
        lineHeight: 1.2,
        letterSpacing: '-0.015em',
        color: 'var(--c-text)',
        margin: 0,
      }}
    >
      {children}
    </h2>
    {right}
  </div>
)
SectionHead.displayName = 'SectionHead'

// Display heading
export const Display = ({
  children,
  size = 28,
  color = 'var(--c-text)',
  italic = false,
  weight = 600,
  style,
}: {
  children: ReactNode
  size?: number
  color?: string
  italic?: boolean
  weight?: number
  style?: CSSProperties
}) => (
  <h1
    style={{
      fontFamily: 'var(--ff-display)',
      fontSize: size,
      fontWeight: weight,
      lineHeight: 1.1,
      letterSpacing: '-0.02em',
      color,
      margin: 0,
      fontStyle: italic ? 'italic' : 'normal',
      ...style,
    }}
  >
    {children}
  </h1>
)
Display.displayName = 'Display'

// Avatar — initials with deterministic color
export const Avatar = ({
  name,
  size = 36,
  color,
  src,
}: {
  name?: string
  size?: number
  color?: string
  src?: string
}) => {
  const init = (name ?? '?')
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
    'var(--c-bleu)',
  ]
  const hash = (name ?? '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const bg = color ?? palette[hash % palette.length]
  return (
    <div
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
      {src ? null : init}
    </div>
  )
}
Avatar.displayName = 'Avatar'

// Striped placeholder
export const ImgPlaceholder = ({
  height = 140,
  label,
  color = 'var(--c-neutral-100)',
  radius = 'var(--r-3)',
}: {
  height?: number
  label?: string
  color?: string
  accent?: string
  radius?: string
}) => (
  <div
    style={{
      height,
      width: '100%',
      borderRadius: radius,
      background: `linear-gradient(135deg, ${color} 0%, #fffbe8 100%)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
      border: '1px solid var(--c-border)',
    }}
  >
    <div
      style={{
        fontFamily: 'var(--ff-mono)',
        fontSize: 10.5,
        color: 'var(--c-text-muted)',
        textTransform: 'uppercase',
        letterSpacing: 0.08,
        background: 'rgba(255,255,255,0.85)',
        padding: '3px 8px',
        borderRadius: 4,
      }}
    >
      {label ?? 'image'}
    </div>
  </div>
)
ImgPlaceholder.displayName = 'ImgPlaceholder'

// Liturgical color pill
export const LiturgPill = ({
  couleur = 'vert',
  label,
}: {
  couleur?: 'vert' | 'blanc' | 'rouge' | 'violet' | 'rose' | 'or'
  label?: string
}) => {
  const map = {
    // Foregrounds darkened for WCAG AAA 7:1+ on the soft pastel backgrounds.
    vert: { bg: '#E3F0DC', fg: '#245024', dot: '#5E8B5C' },
    blanc: { bg: '#F7F3E8', fg: '#6a4e20', dot: '#E0CE8F' },
    rouge: { bg: '#F6E1DE', fg: '#7a2e2e', dot: '#B14B4B' },
    violet: { bg: '#ECE4F4', fg: '#473a72', dot: '#6C5DA8' },
    rose: { bg: '#FAE4E8', fg: '#7a3650', dot: '#E8A6B3' },
    or: { bg: 'var(--c-or-soft)', fg: 'var(--c-or)', dot: 'var(--c-or)' },
  } as const
  const c = map[couleur]
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 'var(--r-pill)',
        background: c.bg,
        color: c.fg,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: 0.04,
        textTransform: 'uppercase',
      }}
    >
      <span
        style={{
          width: 7,
          height: 7,
          borderRadius: '50%',
          background: c.dot,
        }}
      />
      {label ?? couleur}
    </span>
  )
}
LiturgPill.displayName = 'LiturgPill'
