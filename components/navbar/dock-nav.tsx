'use client'

import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from 'motion/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { springGentle, springSnappy, useAppReducedMotion } from '../../lib/motion'

import { TABS, isActive, type Tab } from './navbar-shell-config'
import { NotificationBadge } from './notification-badge'

/**
 * Dock nav — dock flottant animé (remplace AuraBottomNav, décision 2026-06-10).
 *
 * Pilule centrée au-dessus du bord bas, blur fonctionnel (le contenu défile
 * dessous), 5 onglets icône + label. Trois animations, toutes débrayées par
 * useAppReducedMotion :
 *  - magnification au survol pointeur fin (desktop) — distance → scale,
 *  - indicateur actif qui glisse entre onglets (layoutId Motion),
 *  - entrée du dock au premier mount (y + fade).
 *
 * Règle CLAUDE.md inchangée : monté une seule fois dans le layout racine,
 * jamais re-rendu par les pages.
 */
export function DockNav() {
  const pathname = usePathname()
  const reduced = useAppReducedMotion()
  const [unreadCount, setUnreadCount] = useState(0)
  // Infinity = pointeur hors du dock → scale 1 partout
  const mouseX = useMotionValue(Infinity)
  const navRef = useRef<HTMLElement>(null)

  // Contrat e2e (smoke.spec.ts) : data-mounted-at posé une seule fois au mount,
  // prouve que le dock ne se re-monte jamais pendant la navigation.
  useEffect(() => {
    if (navRef.current && !navRef.current.hasAttribute('data-mounted-at')) {
      navRef.current.setAttribute('data-mounted-at', String(Date.now()))
    }
  }, [])

  if (pathname.startsWith('/admin')) return null
  if (pathname.startsWith('/connexion')) return null
  if (pathname.startsWith('/onboarding')) return null
  if (pathname.startsWith('/maintenance')) return null

  return (
    <motion.nav
      ref={navRef}
      id="main-nav"
      aria-label="Navigation principale"
      className="dock"
      initial={reduced ? false : { y: 24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={springGentle}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') mouseX.set(e.clientX)
      }}
      onPointerLeave={() => {
        mouseX.set(Infinity)
      }}
    >
      {TABS.map((tab) => (
        <DockItem
          key={tab.href}
          tab={tab}
          active={isActive(pathname, tab.href)}
          mouseX={mouseX}
          reduced={reduced}
          unreadCount={tab.href === '/notifications' ? unreadCount : 0}
        />
      ))}
      <UnreadCountBridge onCount={setUnreadCount} />
    </motion.nav>
  )
}

function DockItem({
  tab,
  active,
  mouseX,
  reduced,
  unreadCount,
}: {
  tab: Tab
  active: boolean
  mouseX: MotionValue<number>
  reduced: boolean
  unreadCount: number
}) {
  const ref = useRef<HTMLAnchorElement>(null)

  const distance = useTransform(mouseX, (x) => {
    const bounds = ref.current?.getBoundingClientRect()
    if (!bounds) return Infinity
    return x - bounds.x - bounds.width / 2
  })
  const targetScale = useTransform(distance, [-90, 0, 90], [1, 1.18, 1])
  const scale = useSpring(targetScale, springSnappy)

  return (
    <motion.span style={reduced ? undefined : { scale }} className="dock-item-wrap">
      <Link
        ref={ref}
        href={tab.href}
        prefetch
        aria-current={active ? 'page' : undefined}
        className={`dock-item ${active ? 'active' : ''}`}
      >
        {active ? (
          <motion.span
            layoutId="dock-active-pill"
            className="dock-pill"
            aria-hidden="true"
            transition={reduced ? { duration: 0 } : springGentle}
          />
        ) : null}
        <span className="dock-icon">
          <tab.Icon className="h-[22px] w-[22px]" />
          {unreadCount > 0 ? (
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
        <span className="dock-label" aria-hidden="true">
          {tab.shortLabel ?? tab.label}
        </span>
        <span className="sr-only">{tab.label}</span>
      </Link>
    </motion.span>
  )
}

/**
 * Récupère le compteur de notifications non lues (même endpoint que
 * l'ancienne AuraBottomNav). Rend le stub NotificationBadge pour préserver
 * le câblage Web Push existant.
 */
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
