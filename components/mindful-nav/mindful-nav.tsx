'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils/cn'

import { TABS, isActive } from '../navbar/navbar-shell-config'
import { NotificationBadge } from '../navbar/notification-badge'

// Short labels for narrow viewports (mobile primary target).
const SHORT_LABEL: Record<string, string> = {
  '/': 'Accueil',
  '/prier': 'Prier',
  '/communaute': 'Commu.',
  '/notifications': 'Notifs',
  '/parametres': 'Réglages',
}

/**
 * Mindful Moments navbar — floating cream pill, full-bleed dark canvas backdrop.
 *
 * - Mobile: bottom-fixed pill, 5 tabs with icon + label collapsed.
 * - Desktop: bottom-fixed pill centered, icon + visible label.
 *
 * Replaces the previous Liquid-Glass WebGL navbar (components/navbar/) which is
 * preserved in the repo under the rug. If reactivated, mandatory visual control
 * against https://clayharmon.github.io/webgl-liquid-glass/ live reference.
 */
export function MindfulNav() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Hide navbar on admin/payload routes
  if (pathname.startsWith('/admin')) return null

  return (
    <nav
      aria-label="Navigation principale"
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-3',
        'pb-[calc(12px+env(safe-area-inset-bottom))]',
      )}
    >
      <div
        className={cn(
          'pointer-events-auto',
          'inline-flex w-auto max-w-[min(100%,640px)] items-stretch',
          'rounded-full',
          'bg-[#f8f3ee]/95 backdrop-blur-xl backdrop-saturate-150',
          'border border-[rgba(28,50,45,0.08)]',
          'shadow-[0_24px_60px_-20px_rgba(28,50,45,0.5),0_4px_18px_-6px_rgba(0,0,0,0.18)]',
          'p-1',
          'transition-opacity duration-300',
          mounted ? 'opacity-100' : 'opacity-0',
        )}
      >
        {TABS.map((tab) => {
          const active = isActive(pathname, tab.href)
          return (
            <Link
              key={tab.href}
              href={tab.href}
              prefetch
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group relative flex flex-1 flex-col items-center justify-center whitespace-nowrap',
                'h-12 min-w-0 rounded-full px-2 sm:px-4',
                'transition-all duration-200 ease-out',
                'focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[#f8f3ee] focus-visible:outline-none',
                active
                  ? 'bg-[var(--color-primary)] text-[#f8f3ee] shadow-[0_8px_22px_-8px_rgba(28,50,45,0.6)]'
                  : 'text-[var(--color-primary)]/70 hover:bg-[rgba(28,50,45,0.06)] hover:text-[var(--color-primary)]',
              )}
            >
              <span className="relative inline-flex items-center justify-center">
                <tab.Icon className="h-5 w-5" />
                {tab.href === '/notifications' ? (
                  <span className="absolute -top-1 -right-2">
                    <NotificationBadge />
                  </span>
                ) : null}
              </span>
              <span
                className={cn(
                  'mt-0.5 leading-none font-semibold uppercase',
                  'text-[8px] tracking-[0.5px]',
                  'sm:text-[10px] sm:tracking-[1.2px]',
                )}
              >
                <span className="inline sm:hidden">{SHORT_LABEL[tab.href] ?? tab.label}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
