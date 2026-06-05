import type { CSSProperties, ReactNode } from 'react'

import { CommunityIcon, HomeIcon, NotifIcon, PrayIcon, SettingsIcon } from './tab-icon'

export const NAV_HEIGHT = 56
export const NAV_RADIUS = 28
export const PILL_HEIGHT = 44
export const DRAG_THRESHOLD = 4
export const VEL_SMOOTHING = 0.25

export interface Tab {
  href: string
  /** Full accessible label (aria-label, screen readers). */
  label: string
  /** Shorter label used in the bottom nav visible text — keeps 5 tabs from
   * overlapping on 390px viewports. Falls back to label when not set. */
  shortLabel?: string
  Icon: (props: { className?: string }) => ReactNode
}

export const TABS: readonly Tab[] = [
  { href: '/', label: 'Accueil', Icon: HomeIcon },
  { href: '/prier', label: 'Prier', Icon: PrayIcon },
  { href: '/communaute', label: 'Communauté', shortLabel: 'Commu.', Icon: CommunityIcon },
  { href: '/notifications', label: 'Notifications', shortLabel: 'Notifs', Icon: NotifIcon },
  { href: '/parametres', label: 'Paramètres', shortLabel: 'Profil', Icon: SettingsIcon },
]

export const NAV_STYLE: CSSProperties = {
  position: 'fixed',
  left: '50%',
  transform: 'translateX(-50%)',
  height: NAV_HEIGHT,
  display: 'flex',
  alignItems: 'center',
  padding: '0 8px',
  borderRadius: NAV_RADIUS,
  backdropFilter: 'blur(40px) saturate(170%)',
  WebkitBackdropFilter: 'blur(40px) saturate(170%)',
  background: 'rgba(255, 255, 255, 0.45)',
  boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08), inset 0 0 0 0.5px rgba(255, 255, 255, 0.4)',
  overflow: 'visible',
  zIndex: 9999,
  WebkitUserSelect: 'none',
  userSelect: 'none',
  touchAction: 'none',
  cursor: 'pointer',
  maxWidth: 'calc(100vw - 48px)',
}

export const PILL_STYLE: CSSProperties = {
  position: 'absolute',
  top: (NAV_HEIGHT - PILL_HEIGHT) / 2,
  left: 0,
  height: PILL_HEIGHT,
  borderRadius: PILL_HEIGHT / 2,
  background: 'rgba(255, 255, 255, 0.08)',
  backdropFilter: 'brightness(1.2) saturate(1.4)',
  WebkitBackdropFilter: 'brightness(1.2) saturate(1.4)',
  boxShadow:
    'inset 0 1px 1px rgba(255, 255, 255, 0.25), inset 0 -0.5px 1px rgba(255, 255, 255, 0.1), 0 4px 16px rgba(0, 0, 0, 0.1)',
  pointerEvents: 'none',
  willChange: 'transform, width',
  transformOrigin: 'center center',
}

export const ITEM_STYLE: CSSProperties = {
  border: 'none',
  background: 'none',
  fontSize: 10,
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  WebkitUserSelect: 'none',
  userSelect: 'none',
  lineHeight: 1,
  textDecoration: 'none',
}

export const ACTIVE_COLOR = 'rgba(0, 0, 0, 0.85)'
export const INACTIVE_COLOR = 'rgba(0, 0, 0, 0.4)'

export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function activeIndexFromPath(pathname: string | null): number {
  return TABS.findIndex((t) => isActive(pathname, t.href))
}

export interface DragState {
  active: boolean
  moved: boolean
  pointerId: number
  startPointerX: number
  pillStartX: number
  currentX: number
  velocity: number
  prevX: number
}

export function emptyDrag(): DragState {
  return {
    active: false,
    moved: false,
    pointerId: -1,
    startPointerX: 0,
    pillStartX: 0,
    currentX: 0,
    velocity: 0,
    prevX: 0,
  }
}
