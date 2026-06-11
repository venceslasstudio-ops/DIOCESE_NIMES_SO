'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

import { springGentle, springSnappy, useAppReducedMotion } from '../../lib/motion'
import { TABS, isActive } from '../navbar/navbar-shell-config'
import { NotificationBadge } from '../navbar/notification-badge'

/**
 * Tab bar iOS glass (mobile uniquement, DESIGN.md B5) — remplace le dock à
 * magnification. 5 onglets, pilule active animée (layoutId Motion), badge
 * non-lus. Montée une fois dans le layout racine, jamais re-render.
 * En desktop (≥768px) elle est cachée : la nav vit dans la top bar.
 */
export function TabBar() {
  const pathname = usePathname()
  const reduced = useAppReducedMotion()
  const [unreadCount, setUnreadCount] = useState(0)

  if (pathname.startsWith('/admin')) return null
  if (pathname.startsWith('/connexion')) return null
  if (pathname.startsWith('/onboarding')) return null
  if (pathname.startsWith('/maintenance')) return null

  return (
    <nav aria-label="Onglets de navigation" className="tabbar">
      {TABS.map((tab) => {
        const active = isActive(pathname, tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            prefetch
            aria-current={active ? 'page' : undefined}
            className={`tab-item ${active ? 'active' : ''}`}
          >
            {active ? (
              <motion.span
                layoutId="tabbar-active-pill"
                className="tab-pill"
                aria-hidden="true"
                transition={reduced ? { duration: 0 } : springGentle}
              />
            ) : null}
            <span className="tab-icon">
              <tab.Icon className="h-[22px] w-[22px]" />
              {tab.href === '/notifications' && unreadCount > 0 ? (
                <motion.span
                  className="badge-count"
                  aria-hidden="true"
                  initial={reduced ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={springSnappy}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </motion.span>
              ) : null}
            </span>
            <span aria-hidden="true">{tab.shortLabel ?? tab.label}</span>
            <span className="sr-only">{tab.label}</span>
          </Link>
        )
      })}
      <UnreadCountBridge onCount={setUnreadCount} />
    </nav>
  )
}

/** Compteur de notifications non lues (même endpoint que l'ancien dock). */
function UnreadCountBridge({ onCount }: { onCount: (n: number) => void }) {
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const r = await fetch('/api/notifications/unread-count', { credentials: 'include' })
        if (!r.ok) return
        const data: unknown = await r.json()
        if (
          !cancelled &&
          data !== null &&
          typeof data === 'object' &&
          'count' in data &&
          typeof data.count === 'number'
        ) {
          onCount((data as { count: number }).count)
        }
      } catch {
        /* silencieux — le badge reste à 0 */
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [onCount])
  return <NotificationBadge count={0} />
}
