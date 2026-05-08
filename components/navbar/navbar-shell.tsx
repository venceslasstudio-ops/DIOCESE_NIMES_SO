'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'

import { detectWebgl, type WebglCapability } from '@/lib/navbar/detectWebgl'
import { usePrefetchAllTabs } from '@/lib/navbar/usePrefetchAllTabs'

import { NotificationBadge } from './notification-badge'
import { createMotionTracker } from './liquid-glass/motion'
import { LiquidGlassRenderer, parseColor } from './liquid-glass/program'
import { VERTEX_SHADER, FRAGMENT_SHADER } from './liquid-glass/shaders'
import { createSpring, updateSpring } from './liquid-glass/spring'
import { CommunityIcon, HomeIcon, NotifIcon, PrayIcon, SettingsIcon } from './tab-icon'

/* ── Constants (from clayharmon/webgl-liquid-glass) ─────────────────────── */

const NAV_HEIGHT = 56
const NAV_RADIUS = 28
const PILL_HEIGHT = 44
const DRAG_THRESHOLD = 4
const VEL_SMOOTHING = 0.25

/* ── Tab data ──────────────────────────────────────────────────────────── */

interface Tab {
  href: string
  label: string
  Icon: (props: { className?: string }) => ReactNode
}

const TABS: readonly Tab[] = [
  { href: '/', label: 'Accueil', Icon: HomeIcon },
  { href: '/prier', label: 'Prier', Icon: PrayIcon },
  { href: '/communaute', label: 'Communauté', Icon: CommunityIcon },
  { href: '/notifications', label: 'Notifications', Icon: NotifIcon },
  { href: '/parametres', label: 'Paramètres', Icon: SettingsIcon },
]

/* ── Light background styles (Clay Harmon demo variant) ─────────────────── */

const NAV_STYLE: React.CSSProperties = {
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

const PILL_STYLE: React.CSSProperties = {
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

const ITEM_STYLE: React.CSSProperties = {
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

const ACTIVE_COLOR = 'rgba(0, 0, 0, 0.85)'
const INACTIVE_COLOR = 'rgba(0, 0, 0, 0.4)'

/* ── Helpers ───────────────────────────────────────────────────────────── */

function isActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

interface DragState {
  active: boolean
  moved: boolean
  pointerId: number
  startPointerX: number
  pillStartX: number
  currentX: number
  velocity: number
  prevX: number
}

function emptyDrag(): DragState {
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

/* ── Component ─────────────────────────────────────────────────────────── */

export function NavbarShell() {
  const pathname = usePathname()
  const [capability, setCapability] = useState<WebglCapability>('css-fallback')
  const [pendingPath, setPendingPath] = useState<string | null>(null)

  usePrefetchAllTabs()

  useEffect(() => {
    setCapability(detectWebgl())
  }, [])

  useEffect(() => {
    if (pendingPath && pathname && pathname === pendingPath) {
      setPendingPath(null)
    }
  }, [pathname, pendingPath])

  const activePath = pendingPath ?? pathname
  const activeIndex = TABS.findIndex((t) => isActive(activePath, t.href))

  /* ── Refs ──────────────────────────────────────────────────────────── */
  const containerRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pillRef = useRef<HTMLDivElement>(null)
  const activeClipRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([])

  const springX = useRef(createSpring(0))
  const springW = useRef(createSpring(0))
  const springSkew = useRef(createSpring(0))
  const springBulge = useRef(createSpring(0))

  const activeRef = useRef(activeIndex)
  const initializedRef = useRef(false)
  const itemsRef = useRef(TABS)
  const visualTargetRef = useRef(activeIndex)
  const tintColorRef = useRef<[number, number, number]>(parseColor(ACTIVE_COLOR))
  const navWidthRef = useRef(0)
  const drag = useRef<DragState>(emptyDrag())
  const reducedMotionRef = useRef(false)

  activeRef.current = activeIndex
  itemsRef.current = TABS
  tintColorRef.current = parseColor(ACTIVE_COLOR)

  /* ── Mount timestamp (test: navbar must never re-mount during navigation) */
  useEffect(() => {
    const nav = containerRef.current
    if (nav) nav.setAttribute('data-mounted-at', String(Date.now()))
  }, [])

  /* ── prefers-reduced-motion observer ─────────────────────────────────── */
  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mq.matches
    const update = () => {
      reducedMotionRef.current = mq.matches
    }
    mq.addEventListener('change', update)
    return () => {
      mq.removeEventListener('change', update)
    }
  }, [])

  /* ── WebGL init / destroy ────────────────────────────────────────────── */
  const useWebgl = capability === 'webgl' || capability === 'webgl-low'

  useEffect(() => {
    if (!useWebgl) return
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    // Capture ref value at effect time for safe use in cleanup
    const itemRefsSnapshot = itemRefs.current

    let renderer: LiquidGlassRenderer | null = null
    let motion: ReturnType<typeof createMotionTracker> | null = null
    let frame = 0
    let running = true
    let lastTime = performance.now()
    let contextLost = false

    try {
      renderer = new LiquidGlassRenderer(canvas)
      renderer.init(VERTEX_SHADER, FRAGMENT_SHADER)
      motion = createMotionTracker(container)
    } catch {
      setCapability('css-fallback')
      return
    }

    const ro = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect()
      renderer.resize(rect.width, rect.height)
      navWidthRef.current = rect.width

      // Recalculate pill target so it stays aligned with the active tab after resize
      const idx = activeRef.current >= 0 ? activeRef.current : 0
      const btn = itemRefs.current[idx]
      if (btn) {
        const cRect = container.getBoundingClientRect()
        const bRect = btn.getBoundingClientRect()
        springX.current.target = bRect.left - cRect.left + bRect.width / 2
        springW.current.target = bRect.width
        if (!initializedRef.current) {
          springX.current.current = springX.current.target
          springW.current.current = springW.current.target
        }
      }
    })
    ro.observe(container)

    const rect = container.getBoundingClientRect()
    renderer.resize(rect.width, rect.height)
    navWidthRef.current = rect.width

    function updatePillAndClip(
      sx: { current: number; velocity: number },
      sw: { current: number },
      bulge: number,
      skew: number,
    ) {
      const absSkew = Math.abs(skew)
      const morphScaleX = 1 + bulge * 0.12 + Math.min(absSkew * 0.005, 0.2)
      const morphScaleY = 1 + bulge * 0.55 - Math.min(absSkew * 0.003, 0.12)
      const morphSkewDeg = Math.max(-14, Math.min(14, skew * 0.35))

      if (pillRef.current) {
        const pillX = sx.current - sw.current / 2
        // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
        pillRef.current.style.transform = `translateX(${pillX}px) scaleX(${morphScaleX}) scaleY(${morphScaleY}) skewX(${morphSkewDeg}deg)`
        // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
        pillRef.current.style.width = `${sw.current}px`
      }

      const effW = sw.current * morphScaleX
      const effH = PILL_HEIGHT * morphScaleY

      if (activeClipRef.current) {
        const cw = navWidthRef.current
        const effLeft = sx.current - effW / 2
        const effTop = (NAV_HEIGHT - effH) / 2
        const effRight = cw - effLeft - effW
        const effBottom = NAV_HEIGHT - effTop - effH
        const effRadius = Math.min(effW, effH) / 2
        // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
        activeClipRef.current.style.clipPath = `inset(${effTop}px ${effRight}px ${effBottom}px ${effLeft}px round ${effRadius}px)`
      }

      // Fade inactive items' content where the pill covers them. Without
      // this, the gray (regular weight) labels show through the dark
      // (semibold) active labels because identical start positions still
      // produce different glyph x-positions across font weights — leaving a
      // visible "ghost" of the inactive label peeking out from under the
      // pill. We fade the inner icon + label, not the <a> itself, so the
      // focus-visible ring stays intact for keyboard users.
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const cRect = container!.getBoundingClientRect()
      const pillLeft = sx.current - effW / 2
      const pillRight = sx.current + effW / 2
      for (const btn of itemRefs.current) {
        if (!btn) continue
        const bRect = btn.getBoundingClientRect()
        const tabLeft = bRect.left - cRect.left
        const tabRight = tabLeft + bRect.width
        const overlap = Math.max(0, Math.min(pillRight, tabRight) - Math.max(pillLeft, tabLeft))
        const ratio = bRect.width > 0 ? overlap / bRect.width : 0
        const opacity = String(1 - ratio)
        for (const child of Array.from(btn.children)) {
          ;(child as HTMLElement).style.opacity = opacity
        }
      }
    }

    function loop() {
      if (!running || !renderer || !motion || contextLost) return
      if (document.hidden) return

      const now = performance.now()
      const dt = Math.min((now - lastTime) / 1000, 0.064)
      lastTime = now

      const d = drag.current
      const sx = springX.current
      const sw = springW.current
      const sSkew = springSkew.current
      const sBulge = springBulge.current

      const isReduced = reducedMotionRef.current

      if (isReduced) {
        // Instant settle — no animation, just position
        sBulge.current = 0
        sSkew.current = 0
        sx.current = sx.target
        sw.current = sw.target
        updatePillAndClip(sx, sw, 0, 0)
        renderer.render({
          time: 0,
          lightPos: motion.lightPos,
          pillX: sx.current,
          pillWidth: sw.current,
          pillHeight: PILL_HEIGHT,
          navRadius: NAV_RADIUS,
          transitionVel: 0,
          pressAmt: 0,
          tintColor: tintColorRef.current,
        })
        frame = requestAnimationFrame(loop)
        return
      }

      updateSpring(sBulge, dt, 260, 16)

      if (d.active && d.moved) {
        sSkew.target = d.velocity * 0.6
      } else {
        sSkew.target = 0
      }
      updateSpring(sSkew, dt, 150, 7)

      const bulge = sBulge.current
      const skew = sSkew.current

      if (d.active && d.moved) {
        sx.current = d.currentX
        const targetVel = d.velocity / Math.max(dt, 0.001)
        sx.velocity += (targetVel - sx.velocity) * 0.15
        sw.current = sw.target
      } else {
        updateSpring(sx, dt)
        updateSpring(sw, dt)
      }

      updatePillAndClip(sx, sw, bulge, skew)

      renderer.render({
        time: now / 1000,
        lightPos: motion.lightPos,
        pillX: sx.current,
        pillWidth: sw.current * (1 + bulge * 0.12 + Math.min(Math.abs(skew) * 0.005, 0.2)),
        pillHeight: PILL_HEIGHT * (1 + bulge * 0.55 - Math.min(Math.abs(skew) * 0.003, 0.12)),
        navRadius: NAV_RADIUS,
        transitionVel: sx.velocity,
        pressAmt: bulge,
        tintColor: tintColorRef.current,
      })

      frame = requestAnimationFrame(loop)
    }

    // One-frame delay so items have laid out
    const initFrame = requestAnimationFrame(() => {
      const idx = activeRef.current >= 0 ? activeRef.current : 0
      const btn = itemRefs.current[idx]
      if (btn) {
        const cRect = container.getBoundingClientRect()
        const bRect = btn.getBoundingClientRect()
        const x = bRect.left - cRect.left + bRect.width / 2
        const w = bRect.width
        springX.current.target = x
        springW.current.target = w
        springX.current.current = x
        springW.current.current = w
        initializedRef.current = true
        visualTargetRef.current = idx
      }
      frame = requestAnimationFrame(loop)
    })

    const onVisibility = () => {
      if (!document.hidden && !contextLost) {
        lastTime = performance.now()
        if (frame) cancelAnimationFrame(frame)
        frame = requestAnimationFrame(loop)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    const onContextLost = (e: Event) => {
      e.preventDefault()
      contextLost = true
      if (frame) cancelAnimationFrame(frame)
      frame = 0
    }
    const onContextRestored = () => {
      contextLost = false
      setCapability('css-fallback')
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    canvas.addEventListener('webglcontextrestored', onContextRestored)

    return () => {
      running = false
      cancelAnimationFrame(initFrame)
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibility)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      ro.disconnect()
      motion.destroy()
      renderer.destroy()
      // Reset any opacity we set on inactive items so a fallback to CSS-only
      // rendering doesn't leave the active tab invisible.
      for (const btn of itemRefsSnapshot) {
        if (!btn) continue
        for (const child of Array.from(btn.children)) {
          ;(child as HTMLElement).style.opacity = ''
        }
      }
    }
  }, [useWebgl])

  /* ── Sync pill to active tab on route change ────────────────────────── */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const idx = activeRef.current >= 0 ? activeRef.current : 0
    const btn = itemRefs.current[idx]
    if (!btn) return
    const cRect = container.getBoundingClientRect()
    const bRect = btn.getBoundingClientRect()
    const x = bRect.left - cRect.left + bRect.width / 2
    const w = bRect.width
    springX.current.target = x
    springW.current.target = w
    navWidthRef.current = cRect.width
    if (!initializedRef.current) {
      springX.current.current = x
      springW.current.current = w
      initializedRef.current = true
    }
    visualTargetRef.current = idx
  }, [activeIndex])

  /* ── Pointer / drag handlers ───────────────────────────────────────── */
  const findTabAt = useCallback((clientX: number, clientY: number): number => {
    for (let i = 0; i < itemRefs.current.length; i++) {
      const btn = itemRefs.current[i]
      if (!btn) continue
      const r = btn.getBoundingClientRect()
      if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return i
      }
    }
    return -1
  }, [])

  const findNearestTab = useCallback((): number | null => {
    const container = containerRef.current
    if (!container) return null
    const cRect = container.getBoundingClientRect()
    const x = drag.current.currentX
    let bestIdx: number | null = null
    let bestDist = Infinity
    itemRefs.current.forEach((btn, i) => {
      if (!btn) return
      const bRect = btn.getBoundingClientRect()
      const center = bRect.left - cRect.left + bRect.width / 2
      const dist = Math.abs(x - center)
      if (dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    })
    return bestIdx
  }, [])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const container = containerRef.current
      if (!container) return
      const tabIdx = findTabAt(e.clientX, e.clientY)
      if (tabIdx < 0) return

      const pressedItem = itemsRef.current[tabIdx]
      if (!pressedItem) return

      container.setPointerCapture(e.pointerId)

      const cRect = container.getBoundingClientRect()
      const tabItem = itemRefs.current[tabIdx]
      if (!tabItem) return
      const bRect = tabItem.getBoundingClientRect()
      const tabCenterX = bRect.left - cRect.left + bRect.width / 2

      springX.current.target = tabCenterX
      springW.current.target = bRect.width
      visualTargetRef.current = tabIdx

      if (!initializedRef.current) {
        springX.current.current = tabCenterX
        springW.current.current = bRect.width
        initializedRef.current = true
      }

      drag.current = {
        active: true,
        moved: false,
        pointerId: e.pointerId,
        startPointerX: e.clientX,
        pillStartX: tabCenterX,
        currentX: tabCenterX,
        velocity: 0,
        prevX: e.clientX,
      }
      springBulge.current.target = 1
    },
    [findTabAt],
  )

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current
    if (!d.active || e.pointerId !== d.pointerId) return
    const container = containerRef.current
    if (!container) return
    const cRect = container.getBoundingClientRect()
    const dx = e.clientX - d.startPointerX

    if (!d.moved && Math.abs(dx) > DRAG_THRESHOLD) {
      d.moved = true
    }
    if (d.moved) {
      d.currentX = d.pillStartX + dx
      const halfW = springW.current.current / 2
      d.currentX = Math.max(halfW + 8, Math.min(cRect.width - halfW - 8, d.currentX))
    }
    const rawVel = e.clientX - d.prevX
    d.velocity = d.velocity * (1 - VEL_SMOOTHING) + rawVel * VEL_SMOOTHING
    d.prevX = e.clientX
  }, [])

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d.active || e.pointerId !== d.pointerId) return
      d.active = false
      springBulge.current.target = 0

      let finalIdx: number
      if (d.moved) {
        const nearest = findNearestTab()
        finalIdx = nearest ?? visualTargetRef.current
      } else {
        finalIdx = visualTargetRef.current
      }

      // Animate pill to final tab
      const container = containerRef.current
      const btn = itemRefs.current[finalIdx]
      if (container && btn) {
        const cRect = container.getBoundingClientRect()
        const bRect = btn.getBoundingClientRect()
        springX.current.target = bRect.left - cRect.left + bRect.width / 2
        springW.current.target = bRect.width
      }
      visualTargetRef.current = finalIdx
    },
    [findNearestTab],
  )

  /* ── Keyboard nav ──────────────────────────────────────────────────── */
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
    <nav
      ref={containerRef}
      role="navigation"
      aria-label="Navigation principale"
      className="bottom-2 md:bottom-6"
      style={NAV_STYLE}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Pill */}
      <div ref={pillRef} style={PILL_STYLE} />

      {/* WebGL overlay */}
      {useWebgl ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            borderRadius: NAV_RADIUS,
            pointerEvents: 'none',
          }}
        />
      ) : null}

      {/* Inactive layer (always visible, full width) */}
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

      {/* Active layer (clipped to pill shape — hard edge) */}
      <div
        ref={activeClipRef}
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
    </nav>
  )
}
