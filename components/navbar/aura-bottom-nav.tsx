'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { TABS, isActive } from './navbar-shell-config'
import { NotificationBadge } from './notification-badge'

/**
 * Aura bottom navbar — Liquid Glass CSS-only (no WebGL).
 *
 * Mirrors the `Navbar` component declared in the Claude Design mockup
 * `shared.jsx` (5 tabs, icon + label below, sage active state with pill-bg,
 * notification badge). Uses the `.navbar` / `.tab` / `.pill-bg` /
 * `.badge-count` utility classes defined in `app/globals.css`.
 *
 * Replaces `MindfulNav` (kept in repo for reference) — the previous
 * floating-pill design did not match the mockup.
 *
 * The previous Liquid-Glass WebGL navbar (components/navbar/navbar-shell.tsx)
 * remains "sous le coude" — re-activation requires visual control against
 * https://clayharmon.github.io/webgl-liquid-glass/ live reference.
 */
export function AuraBottomNav() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Hide navbar on admin/payload routes
  if (pathname.startsWith('/admin')) return null
  if (pathname.startsWith('/connexion')) return null
  if (pathname.startsWith('/onboarding')) return null
  if (pathname.startsWith('/maintenance')) return null

  return (
    <nav
      aria-label="Navigation principale"
      className="navbar"
      style={{
        opacity: mounted ? 1 : 0,
        transition: 'opacity 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href)
        const isNotifs = tab.href === '/notifications'
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch
            aria-current={active ? 'page' : undefined}
            className={`tab ${active ? 'active' : ''}`}
          >
            {active ? <span className="pill-bg" aria-hidden="true" /> : null}
            <span style={{ position: 'relative', display: 'inline-flex' }}>
              <tab.Icon className="h-[22px] w-[22px]" />
              {isNotifs && unreadCount > 0 ? (
                <span className="badge-count" aria-hidden="true">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              ) : null}
              {isNotifs ? <NotificationBadgeBridge onCount={setUnreadCount} /> : null}
              <span className="sr-only">{tab.label}</span>
            </span>
            <span aria-hidden="true">{tab.shortLabel ?? tab.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/**
 * Reads the unread count via the existing NotificationBadge stub component
 * (will become a Web Push subscription wire later). For now the badge stays
 * 0 unless something updates it via the existing /api/notifications/unread-count
 * endpoint. Lightweight bridge avoids importing the badge twice.
 */
function NotificationBadgeBridge({ onCount }: { onCount: (n: number) => void }) {
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const r = await fetch('/api/notifications/unread-count', { credentials: 'include' })
        if (!r.ok) return
        const data = await r.json()
        if (
          !cancelled &&
          data &&
          typeof data === 'object' &&
          'count' in data &&
          typeof data.count === 'number'
        ) {
          onCount((data as { count: number }).count)
        }
      } catch {
        /* silent — badge stays at 0 */
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [onCount])
  return <NotificationBadge count={0} />
}
