// Sous-ensemble des primitives Aura nécessaires aux pages publiques du
// paroissien. Pas de 'use client' — pure SVG/HTML.

import type { CSSProperties, ReactNode } from 'react'

interface IconProps {
  size?: number
  fill?: boolean
  color?: string
  style?: CSSProperties
  strokeWidth?: number
  'aria-hidden'?: boolean
}

const mkIcon = (paths: ReactNode, defaultSw = 1.6) => {
  const Icon = ({
    size = 22,
    fill = false,
    color,
    style,
    strokeWidth,
    'aria-hidden': ariaHidden = true,
  }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden={ariaHidden}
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

export const IconHome = mkIcon(
  <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-3v-7H8v7H5a2 2 0 0 1-2-2z" />,
)
export const IconCandle = mkIcon(
  <>
    <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
    <rect x="9" y="9" width="6" height="11" rx="1" />
    <path d="M9 14h6" />
  </>,
)
export const IconPeople = mkIcon(
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M22 21v-.5a4 4 0 0 0-4-4h-1" />
  </>,
)
export const IconDoor = mkIcon(
  <>
    <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
    <path d="M4 21h16" />
    <circle cx="14" cy="12" r=".8" />
  </>,
)
export const IconSearch = mkIcon(
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </>,
)
export const IconMapPin = mkIcon(
  <>
    <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
    <circle cx="12" cy="9" r="2.5" />
  </>,
)
export const IconChevRight = mkIcon(<path d="m9 6 6 6-6 6" />)
export const IconChevLeft = mkIcon(<path d="m15 6-6 6 6 6" />)
export const IconPhone = mkIcon(
  <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />,
)
export const IconMail = mkIcon(
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </>,
)
export const IconWifiOff = mkIcon(
  <>
    <path d="m1 1 22 22" />
    <path d="M8.5 16.5a5 5 0 0 1 7 0" />
    <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
    <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
    <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
    <circle cx="12" cy="20" r=".6" fill="currentColor" />
  </>,
)

/**
 * Wordmark — version minimaliste du logo Diocèse pour le paroissien.
 * Pas d'image bitmap pour rester léger.
 */
export const Wordmark = ({ color = 'var(--c-secondary)' }: { color?: string }) => (
  <span
    style={{
      fontFamily: 'var(--ff-display)',
      fontSize: 18,
      fontWeight: 600,
      letterSpacing: '-0.01em',
      color,
      lineHeight: 1,
    }}
  >
    Nîmes <span style={{ opacity: 0.6, fontWeight: 400 }}>Sud-Ouest</span>
  </span>
)
