import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

const baseProps: SVGProps<SVGSVGElement> = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
}

/* Aura icon set — linear stroke 1.6 (Solar-inspired), 24×24.
   Mirrors the icons declared in the design mockup `shared.jsx` so the
   live app and the source mockup remain visually identical. */

export function HomeIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-3v-7H8v7H5a2 2 0 0 1-2-2z" />
    </svg>
  )
}

/* Candle — used for /prier in the mockup navbar */
export function PrayIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
      <rect x="9" y="9" width="6" height="11" rx="1" />
      <path d="M9 14h6" />
    </svg>
  )
}

export function CommunityIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 21c0-3.5 2.7-6 6-6s6 2.5 6 6" />
      <circle cx="17" cy="9" r="3" />
      <path d="M16 15c2.8 0 5 2 5 5" />
    </svg>
  )
}

export function NotifIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </svg>
  )
}

/* User — used for /parametres in the mockup navbar */
export function SettingsIcon(props: IconProps) {
  return (
    <svg {...baseProps} {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </svg>
  )
}
