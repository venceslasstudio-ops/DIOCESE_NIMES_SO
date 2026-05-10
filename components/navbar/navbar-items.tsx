'use client'

import Link from 'next/link'
import { useSyncExternalStore, type KeyboardEvent, type MouseEvent, type RefObject } from 'react'

import { getActivePath, setPendingPath, subscribeActivePath } from './navbar-active-store'
import { INACTIVE_COLOR, ITEM_STYLE, TABS, isActive } from './navbar-shell-config'
import { NotificationBadge } from './notification-badge'

interface Props {
  itemRefs: RefObject<(HTMLAnchorElement | null)[]>
  linkRefs: RefObject<(HTMLAnchorElement | null)[]>
}

function getServerSnapshot(): string | null {
  return null
}

export function NavbarItems({ itemRefs, linkRefs }: Props) {
  const activePath = useSyncExternalStore(subscribeActivePath, getActivePath, getServerSnapshot)

  const onKeyDown = (e: KeyboardEvent<HTMLAnchorElement>, index: number) => {
    const last = TABS.length - 1
    let next: number | null = null
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = index === last ? 0 : index + 1
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        next = index === 0 ? last : index - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = last
        break
      default:
        return
    }
    e.preventDefault()
    linkRefs.current[next]?.focus()
  }

  const focusMain = () => {
    window.requestAnimationFrame(() => {
      document.getElementById('main-content')?.focus({ preventScroll: true })
    })
  }

  return (
    <>
      {TABS.map((tab, i) => {
        const active = isActive(activePath, tab.href)
        const showBadge = tab.href === '/notifications'
        return (
          <Link
            key={tab.href}
            href={tab.href}
            ref={(el) => {
              itemRefs.current[i] = el
              linkRefs.current[i] = el
            }}
            prefetch
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
            onClick={(event: MouseEvent<HTMLAnchorElement>) => {
              if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
              ) {
                return
              }
              setPendingPath(tab.href)
              focusMain()
            }}
            onKeyDown={(e) => {
              onKeyDown(e, i)
            }}
            className="relative flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2 focus-visible:outline-none md:flex-row md:gap-2 md:px-5"
            style={{
              ...ITEM_STYLE,
              position: 'relative',
              zIndex: 1,
              color: INACTIVE_COLOR,
              fontWeight: 400,
            }}
          >
            <div className="flex-shrink-0" style={{ fontSize: 20, lineHeight: 1 }}>
              <tab.Icon />
            </div>
            <div className="grid">
              <div style={{ gridArea: '1 / 1' }}>{tab.label}</div>
              <div
                aria-hidden
                style={{
                  gridArea: '1 / 1',
                  fontWeight: 600,
                  visibility: 'hidden',
                  pointerEvents: 'none',
                }}
              >
                {tab.label}
              </div>
            </div>
            {showBadge ? <NotificationBadge count={0} /> : null}
          </Link>
        )
      })}
    </>
  )
}
