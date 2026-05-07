'use client'

import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type SVGProps,
} from 'react'

import { detectWebgl, type WebglCapability } from '@/lib/navbar/detectWebgl'
import { usePrefetchAllTabs } from '@/lib/navbar/usePrefetchAllTabs'

import { CssGlassFallback } from './css-glass-fallback'
import { NotificationBadge } from './notification-badge'
import {
  CommunityIcon,
  HomeIcon,
  NotifIcon,
  PrayIcon,
  SettingsIcon,
} from './tab-icon'
import { TabLink } from './tab-link'

const LiquidGlassCanvas = dynamic(
  () => import('./liquid-glass-canvas').then((m) => m.LiquidGlassCanvas),
  { ssr: false, loading: () => null },
)

interface Tab {
  href: string
  label: string
  short: string
  Icon: ComponentType<SVGProps<SVGSVGElement>>
}

const TABS: readonly Tab[] = [
  { href: '/', label: 'Accueil', short: 'Accueil', Icon: HomeIcon },
  { href: '/prier', label: 'Prier — lectures du jour', short: 'Prier', Icon: PrayIcon },
  { href: '/communaute', label: 'Communauté', short: 'Communauté', Icon: CommunityIcon },
  { href: '/notifications', label: 'Notifications', short: 'Notifs', Icon: NotifIcon },
  { href: '/parametres', label: 'Paramètres', short: 'Paramètres', Icon: SettingsIcon },
]

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function NavbarShell() {
  const pathname = usePathname()
  const [capability, setCapability] = useState<WebglCapability>('css-fallback')
  const [pendingPath, setPendingPath] = useState<string | null>(null)
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])

  usePrefetchAllTabs()

  useEffect(() => {
    setCapability(detectWebgl())
  }, [])

  // Clear optimistic state once the real navigation lands.
  useEffect(() => {
    if (pendingPath && pathname && pathname === pendingPath) {
      setPendingPath(null)
    }
  }, [pathname, pendingPath])

  const useWebgl = capability === 'webgl' || capability === 'webgl-low'
  const lowPower = capability === 'webgl-low'

  const handleDegrade = useCallback(() => { setCapability('css-fallback'); }, [])

  const activePath = pendingPath ?? pathname

  const focusMain = () => {
    window.requestAnimationFrame(() => {
      document.getElementById('main-content')?.focus({ preventScroll: true })
    })
  }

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

  return (
    <nav
      role="navigation"
      aria-label="Navigation principale"
      className={[
        'fixed z-40 isolate',
        // Mobile: bottom bar — respect safe-area for iPhone home indicator.
        'inset-x-0 bottom-0 h-16 border-t border-[rgba(225,229,223,0.10)]',
        'pb-[env(safe-area-inset-bottom)]',
        // Desktop: left rail
        'md:inset-y-0 md:left-0 md:right-auto md:top-0 md:h-full md:w-20 md:border-t-0 md:border-r md:border-[rgba(225,229,223,0.10)] md:pb-0',
      ].join(' ')}
      style={{
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        {useWebgl ? (
          <LiquidGlassCanvas lowPower={lowPower} onDegrade={handleDegrade} />
        ) : (
          <CssGlassFallback />
        )}
      </div>

      <ul
        className={[
          'relative z-10 flex h-full w-full items-stretch',
          'md:flex-col md:items-center md:justify-start md:gap-2 md:py-4',
        ].join(' ')}
      >
        {TABS.map((tab, index) => {
          const active = isActive(activePath, tab.href)
          const showBadge = tab.href === '/notifications'
          return (
            <li key={tab.href} className="flex flex-1 items-stretch md:flex-none md:w-full">
              <TabLink
                href={tab.href}
                label={tab.label}
                active={active}
                linkRef={(el) => {
                  linkRefs.current[index] = el
                }}
                onKeyDown={(e) => { onKeyDown(e, index); }}
                onNavigate={(href) => {
                  setPendingPath(href)
                  focusMain()
                }}
              >
                <tab.Icon className="h-6 w-6" />
                {showBadge ? <NotificationBadge count={0} /> : null}
              </TabLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
