// Pure SVG icons pour la navbar — pas de 'use client', pas de dépendance lucide.
import type { CSSProperties, ReactNode } from 'react'

interface IconProps {
  size?: number
  color?: string
  style?: CSSProperties
}

const mk = (paths: ReactNode, sw = 1.6) => {
  const C = ({ size = 22, color, style }: IconProps) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0, color: color ?? 'currentColor', ...style }}
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths}
    </svg>
  )
  return C
}

export const IconHome = mk(<path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-3v-7H8v7H5a2 2 0 0 1-2-2z" />)
export const IconCandle = mk(
  <>
    <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
    <rect x="9" y="9" width="6" height="11" rx="1" />
    <path d="M9 14h6" />
  </>,
)
export const IconPeople = mk(
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M22 21v-.5a4 4 0 0 0-4-4h-1" />
  </>,
)
export const IconChurch = mk(
  <>
    <path d="M12 2v6" />
    <path d="M9 5h6" />
    <path d="M5 21V11l7-4 7 4v10" />
    <path d="M9 21v-5a3 3 0 0 1 6 0v5" />
    <path d="M3 21h18" />
  </>,
)
export const IconCog = mk(
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </>,
)
