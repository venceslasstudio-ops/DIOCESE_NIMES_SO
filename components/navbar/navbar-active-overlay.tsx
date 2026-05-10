'use client'

import { forwardRef } from 'react'

import { ACTIVE_COLOR, ITEM_STYLE, TABS } from './navbar-shell-config'
import { NotificationBadge } from './notification-badge'

// Active layer: identical labels rendered in semibold, then clipped to the
// pill shape via clipPath driven by the animation loop. Static markup —
// nothing here changes per route, the visual state lives entirely in the
// imperative clipPath update.
export const NavbarActiveOverlay = forwardRef<HTMLDivElement>(function NavbarActiveOverlay(_, ref) {
  return (
    <div
      ref={ref}
      aria-hidden
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        pointerEvents: 'none',
        zIndex: 2,
        clipPath: 'inset(100% 100% 100% 100%)',
      }}
    >
      {TABS.map((tab) => {
        const showBadge = tab.href === '/notifications'
        return (
          <div
            key={tab.href}
            className="relative flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 md:flex-row md:gap-2 md:px-5"
            style={{ ...ITEM_STYLE, color: ACTIVE_COLOR, fontWeight: 600 }}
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
          </div>
        )
      })}
    </div>
  )
})
