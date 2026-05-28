import * as React from 'react'

interface IconProps {
  size?: number
  fill?: boolean
  color?: string
  className?: string
  style?: React.CSSProperties
  'aria-label'?: string
}

type Path = React.ReactNode

const make = (paths: Path, sw = 1.6): React.FC<IconProps> => {
  const C: React.FC<IconProps> = ({
    size = 22,
    fill = false,
    color,
    className,
    style,
    ...rest
  }) => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden={rest['aria-label'] ? undefined : 'true'}
      style={{ flexShrink: 0, color: color ?? 'currentColor', ...style }}
      fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'}
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={rest['aria-label'] ? 'img' : undefined}
      aria-label={rest['aria-label']}
    >
      {paths}
    </svg>
  )
  return C
}

export const I = {
  home: make(<path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-3v-7H8v7H5a2 2 0 0 1-2-2z" />),
  candle: make(
    <>
      <path d="M12 2c-.8 1.5-2 2.5-2 4a2 2 0 0 0 4 0c0-1.5-1.2-2.5-2-4z" />
      <rect x="9" y="9" width="6" height="11" rx="1" />
      <path d="M9 14h6" />
    </>,
  ),
  people: make(
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3 21c0-3.5 2.7-6 6-6s6 2.5 6 6" />
      <circle cx="17" cy="9" r="3" />
      <path d="M16 15c2.8 0 5 2 5 5" />
    </>,
  ),
  bell: make(
    <>
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>,
  ),
  gear: make(
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>,
  ),
  search: make(
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>,
  ),
  chevronRight: make(<path d="m9 6 6 6-6 6" />),
  chevronLeft: make(<path d="m15 6-6 6 6 6" />),
  chevronDown: make(<path d="m6 9 6 6 6-6" />),
  arrowRight: make(<path d="M5 12h14m-6-6 6 6-6 6" />),
  arrowLeft: make(<path d="M19 12H5m6-6-6 6 6 6" />),
  plus: make(<path d="M12 5v14M5 12h14" />),
  minus: make(<path d="M5 12h14" />),
  close: make(<path d="M18 6 6 18M6 6l12 12" />),
  check: make(<path d="M5 12.5 9.5 17 19 7" />),
  calendar: make(
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 9h18M8 3v4M16 3v4" />
    </>,
  ),
  mapPin: make(
    <>
      <path d="M12 21s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>,
  ),
  clock: make(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>,
  ),
  heart: make(<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z" />),
  cross: make(<path d="M12 2v20M5 9h14" />),
  book: make(
    <>
      <path d="M4 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H4z" />
      <path d="M20 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z" />
    </>,
  ),
  mic: make(
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </>,
  ),
  send: make(<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />),
  image: make(
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="m3 17 5-5 4 4 3-3 6 6" />
    </>,
  ),
  share: make(
    <>
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="6" r="3" />
      <circle cx="18" cy="18" r="3" />
      <path d="m9 11 6-3.5M9 13l6 3.5" />
    </>,
  ),
  eye: make(
    <>
      <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="2.5" />
    </>,
  ),
  moon: make(<path d="M20 14.5A8 8 0 1 1 9.5 4a6 6 0 0 0 10.5 10.5z" />),
  sun: make(
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2m-2.8-7.2-1.4 1.4M6.2 17.8l-1.4 1.4M4.8 4.8l1.4 1.4m11.6 11.6 1.4 1.4" />
    </>,
  ),
  user: make(
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" />
    </>,
  ),
  lock: make(
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>,
  ),
  mail: make(
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>,
  ),
  phone: make(
    <path d="M21 17v3a2 2 0 0 1-2.2 2 19 19 0 0 1-8.3-3 19 19 0 0 1-6-6A19 19 0 0 1 1.5 4.8 2 2 0 0 1 3.5 2.5h3a2 2 0 0 1 2 1.7 13 13 0 0 0 .7 2.8 2 2 0 0 1-.5 2.1L7.4 10.4a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7A2 2 0 0 1 21 17z" />,
  ),
  chatBubble: make(<path d="M21 12a8 8 0 0 1-12 7l-5 1 1.5-4.5A8 8 0 1 1 21 12z" />),
  handHeart: make(
    <>
      <path d="M3 12.5c2-2 3.5-3.5 5.5-3.5s3 1.5 3 3.5-1.5 4-3 5l-3 3-3-3a3 3 0 0 1 .5-5z" />
      <path d="M14 6c.5-1 1.5-2 3-2 1.6 0 3 1.4 3 3 0 2-2 4-4 5" />
    </>,
  ),
  mega: make(<path d="M3 11v2a2 2 0 0 0 2 2h4l8 5V4l-8 5H5a2 2 0 0 0-2 2z" />),
  star: make(<path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" />),
  flag: make(<path d="M5 3v18M5 4h12l-2 4 2 4H5" />),
  shield: make(<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" />),
  palette: make(
    <>
      <path d="M12 3a9 9 0 0 0 0 18 2 2 0 0 0 2-2 1.5 1.5 0 0 1 1.5-1.5h2A3.5 3.5 0 0 0 21 14a9 9 0 0 0-9-11z" />
      <circle cx="7.5" cy="11" r="1.2" fill="currentColor" />
      <circle cx="9.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="14.5" cy="7" r="1.2" fill="currentColor" />
      <circle cx="17" cy="11" r="1.2" fill="currentColor" />
    </>,
  ),
  logout: make(
    <path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M10 12h11m0 0-3-3m3 3-3 3" />,
  ),
  upload: make(<path d="M12 16V4m0 0-4 4m4-4 4 4M4 20h16" />),
  download: make(<path d="M12 4v12m0 0 4-4m-4 4-4-4M4 20h16" />),
  play: make(<path d="M6 4v16l14-8z" />, 1.4),
  pause: make(
    <>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </>,
  ),
  headphones: make(
    <>
      <path d="M4 14v3a2 2 0 0 0 2 2h2v-7H6a2 2 0 0 0-2 2zM20 14v3a2 2 0 0 1-2 2h-2v-7h2a2 2 0 0 1 2 2zM4 14a8 8 0 0 1 16 0" />
    </>,
  ),
  water: make(<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" />),
  rings: make(
    <>
      <circle cx="9" cy="14" r="6" />
      <circle cx="15" cy="14" r="6" />
      <path d="M9 8c-.5-1.5-2-3-2-5h4M15 8c.5-1.5 2-3 2-5h-4" />
    </>,
  ),
  flame: make(<path d="M12 3s6 5 6 11a6 6 0 0 1-12 0c0-2 1-3 1-5 1.5 1.5 3 2 3 2s-1-3 2-8z" />),
  bread: make(
    <path d="M5 11a7 7 0 0 1 14 0c1 0 2 1 2 2.5s-1 2.5-2 2.5v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-3c-1 0-2-1-2-2.5S4 11 5 11z" />,
  ),
  warning: make(<path d="M12 3 2 20h20zM12 10v5M12 18v.5" />),
  info: make(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v.5M12 11v6" />
    </>,
  ),
  refresh: make(<path d="M20 4v6h-6M4 20v-6h6M20 10a8 8 0 0 0-14-4M4 14a8 8 0 0 0 14 4" />),
  sparkles: make(
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4m-2.5-6.5L16 8m-8 8-2.5 2.5M5.5 5.5 8 8m8 8 2.5 2.5" />,
  ),
  filter: make(<path d="M3 5h18l-7 9v6l-4-2v-4z" />),
  grid: make(
    <>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="3" width="8" height="8" rx="1" />
      <rect x="3" y="13" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
    </>,
  ),
  list: make(
    <>
      <path d="M8 6h13M8 12h13M8 18h13" />
      <circle cx="4" cy="6" r="1" fill="currentColor" />
      <circle cx="4" cy="12" r="1" fill="currentColor" />
      <circle cx="4" cy="18" r="1" fill="currentColor" />
    </>,
  ),
  kebab: make(
    <>
      <circle cx="12" cy="5" r="1.5" fill="currentColor" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      <circle cx="12" cy="19" r="1.5" fill="currentColor" />
    </>,
  ),
  verified: make(
    <>
      <path d="m12 3 2.4 1.8 3 .2.2 3L19.4 10 17.6 12.4l.2 3-3 .2L12 17.4 9.6 15.6l-3-.2-.2-3L4.6 10l1.8-2.4-.2-3 3-.2z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>,
  ),
  ban: make(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m5.5 5.5 13 13" />
    </>,
  ),
  text: make(<path d="M5 6V4.5h14V6M12 4.5v15M9 19.5h6" />),
  qr: make(
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2v2h-2zM18 14h2M14 18h2v2M18 16v4" />
    </>,
  ),
  archive: make(
    <>
      <rect x="3.5" y="4.5" width="17" height="4" rx="1" />
      <path d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5M10 13h4" />
    </>,
  ),
  church: make(
    <>
      <path d="M12 3v6M9.5 5.5h5" />
      <path d="M4.5 20.5V12L12 7.5 19.5 12v8.5h-15Z" />
      <path d="M10 20.5v-4.5h4v4.5" />
    </>,
  ),
  doc: make(
    <>
      <path d="M6.5 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 20V5a1.5 1.5 0 0 1 1.5-1.5Z" />
      <path d="M13.5 3.5v5h5" />
    </>,
  ),
  euro: make(
    <>
      <path d="M18 6.5A7 7 0 0 0 6 12a7 7 0 0 0 12 5.5" />
      <path d="M4 10h9M4 14h7" />
    </>,
  ),
  trash: make(
    <>
      <path d="M5 7h14M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4L17.5 7" />
    </>,
  ),
}

export type IconName = keyof typeof I
