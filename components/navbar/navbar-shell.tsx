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
} from 'react'

import { I } from '@/components/design-system/primitives'
import { detectWebgl, type WebglCapability } from '@/lib/navbar/detectWebgl'
import { usePrefetchAllTabs } from '@/lib/navbar/usePrefetchAllTabs'
import { useNotificationCount } from '@/components/notifications/notification-count-provider'

import { CssGlassFallback } from './css-glass-fallback'
import { NotificationBadge } from './notification-badge'
import { createMotionTracker } from './liquid-glass/motion'
import { LiquidGlassRenderer, parseColor } from './liquid-glass/program'
import { VERTEX_SHADER, FRAGMENT_SHADER } from './liquid-glass/shaders'
import { createSpring, updateSpring } from './liquid-glass/spring'

type IconComponent = (props: { size?: number; fill?: boolean }) => ReturnType<typeof I.home>

function NotificationBadgeLive() {
  const snapshot = useNotificationCount()
  return <NotificationBadge count={snapshot.count} />
}

/**
 * Label wrapper. Truncates with ellipsis when the active/inactive label
 * is wider than the (flex:1) tab — necessary on a 390px iPhone viewport
 * where "Communauté" bold renders at ~105px but each tab only gets 70px.
 *
 * The clayharmon "hidden bold span reserves max width" trick is omitted
 * here because all tabs use `flex: 1 1 0%` and stay equal-width regardless
 * of label weight, so the bold/regular swap can never cause a layout
 * shift in the first place.
 */
function TabLabel({ children, bold }: { children: React.ReactNode; bold: boolean }) {
  return (
    <span
      style={{
        fontWeight: bold ? 600 : 500,
        maxWidth: '100%',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'block',
      }}
    >
      {children}
    </span>
  )
}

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
  Icon: IconComponent
}

const TABS: readonly Tab[] = [
  { href: '/', label: 'Accueil', Icon: I.home },
  { href: '/prier', label: 'Prier', Icon: I.candle },
  { href: '/communaute', label: 'Communauté', Icon: I.people },
  { href: '/notifications', label: 'Notifs', Icon: I.bell },
  { href: '/parametres', label: 'Paramètres', Icon: I.user },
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
  // Long-press on iOS Safari triggers the link preview / share callout —
  // kill it so the navbar feels native (drag pill, no system menu).
  WebkitTouchCallout: 'none',
  touchAction: 'none',
  cursor: 'pointer',
  // 24px de marge totale (12 de chaque côté) au lieu de 48px : on a besoin
  // de chaque pixel pour caser "Communauté" et "Paramètres" sans déborder
  // sur un viewport iPhone 14 (390px). En desktop la nav reste largement
  // sous-dimensionnée donc rien ne change visuellement.
  maxWidth: 'calc(100vw - 24px)',
  // Clean stacking context so the WebGL canvas / fallback overlay composite
  // correctly above page content. We intentionally do NOT use `contain` here:
  // `contain: paint` + position:fixed + a transformed ancestor triggers a
  // known iOS Safari bug where the pill/canvas vanishes entirely.
  isolation: 'isolate',
}

/**
 * Pill = full clayharmon liquid-glass lens, adapted to our LIGHT glass
 * theme (the upstream demo runs on a dark colorful bg, so its values are
 * inverted here). Five composited layers, top → bottom:
 *
 *   1. backdrop-filter `brightness(0.97) saturate(1.5)` — THE liquid lens.
 *      Sub-1 brightness slightly darkens the pill area (creates the tactile
 *      "depression" feel on a light bg); saturate(1.5) pops the colors of
 *      whatever sits behind the navbar, giving the magnifying-glass effect.
 *   2. paroisse-green tint at 18% — keeps the active-tab signal even when
 *      no WebGL refraction is running on top.
 *   3. inset top highlight (white 55%) — directional light from above.
 *   4. inset bottom shadow (black 8%) — back edge of the lens.
 *   5. inset paroisse border (0.5px green 35%) — subtle definition.
 *   6. outer drop shadow + paroisse glow halo — gives the pill its lifted feel.
 *
 * The WebGL shader (shaders.ts) paints chromatic aberration, specular
 * sweep, and ambient shimmer ON TOP of this base — so the static look
 * already reads as "liquid glass" even with WebGL disabled.
 */
const PILL_STYLE: React.CSSProperties = {
  position: 'absolute',
  top: (NAV_HEIGHT - PILL_HEIGHT) / 2,
  left: 0,
  height: PILL_HEIGHT,
  borderRadius: PILL_HEIGHT / 2,
  background: 'rgba(122, 158, 126, 0.18)',
  backdropFilter: 'brightness(0.97) saturate(1.5)',
  WebkitBackdropFilter: 'brightness(0.97) saturate(1.5)',
  boxShadow: [
    'inset 0 1px 1px rgba(255, 255, 255, 0.55)',
    'inset 0 -0.5px 1px rgba(0, 0, 0, 0.08)',
    'inset 0 0 0 0.5px rgba(122, 158, 126, 0.35)',
    '0 2px 8px rgba(0, 0, 0, 0.08)',
    '0 0 14px rgba(122, 158, 126, 0.15)',
  ].join(', '),
  pointerEvents: 'none',
  willChange: 'transform, width',
  transformOrigin: 'center center',
  // Sit above the canvas / CSS fallback overlay (sibling, but declared
  // later in JSX). Without z-index the mix-blend layers of the fallback
  // erase the pill on Android.
  zIndex: 1,
}

const ITEM_STYLE: React.CSSProperties = {
  border: 'none',
  background: 'none',
  // 9px on mobile: at 9.5 "Communauté" bold-reserved (~62px) still bled
  // into "Notifs" on a 390px iPhone viewport (tab inner ≈ 61px). 9 gives
  // ~58px label and a safe ~3px breathing space on each side. Desktop
  // bumps font up via the responsive className.
  fontSize: 9,
  fontWeight: 500,
  fontFamily:
    'var(--ff-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif)',
  cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
  WebkitUserSelect: 'none',
  userSelect: 'none',
  // Long-press suppression on every supported mobile browser:
  // - WebKitTouchCallout: iOS Safari link preview popup
  // - WebkitUserDrag/userDrag: kills drag-to-bookmark on Chrome/Android
  // - touchAction: 'none' on the <a> itself is the one Chrome Android
  //   actually honours to suppress the system "Copy link / Share" menu.
  //   touch-action is NOT inherited, so setting it on the parent <nav>
  //   is not enough — it has to land on the link element.
  WebkitTouchCallout: 'none',
  // @ts-expect-error vendor-only property, no DOM standard equivalent
  WebkitUserDrag: 'none',
  touchAction: 'none',
  lineHeight: 1,
  textDecoration: 'none',
}

/* AAA-compliant colors: both ≥ 7:1 against worst-case glass bg (pure white) */
const ACTIVE_COLOR = 'var(--c-secondary, #445b46)'
const ACTIVE_TINT = '#445b46'
const INACTIVE_COLOR = 'var(--c-text-muted, #4b574d)'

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
    if (!pendingPath) return
    if (pathname && pathname === pendingPath) {
      setPendingPath(null)
      return
    }
    // Clear stale pending-path after 1.5s even if pathname never matches —
    // covers middleware redirects (e.g. /parametres → /connexion) where the
    // optimistic pill would otherwise stay on the wrong tab forever.
    const t = window.setTimeout(() => {
      setPendingPath(null)
    }, 1500)
    return () => {
      window.clearTimeout(t)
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
  const tintColorRef = useRef<[number, number, number]>(parseColor(ACTIVE_TINT))
  const navWidthRef = useRef(0)
  const drag = useRef<DragState>(emptyDrag())
  const reducedMotionRef = useRef(false)

  activeRef.current = activeIndex
  itemsRef.current = TABS
  tintColorRef.current = parseColor(ACTIVE_TINT)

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
    const container = containerRef.current
    if (!container) return
    // Canvas is only present in the DOM when useWebgl is true (see JSX).
    // The pill + spring loop runs regardless so the active-tab indicator is
    // always visible, even on devices where WebGL fails to initialise.
    const canvas = useWebgl ? canvasRef.current : null
    // Capture ref value at effect time for safe use in cleanup
    const itemRefsSnapshot = itemRefs.current

    let renderer: LiquidGlassRenderer | null = null
    let frame = 0
    let running = true
    let lastTime = performance.now()
    let lastRender = 0
    let contextLost = false

    // Adaptive frame interval: render every frame while interacting / springs
    // are settling, fall back to ~30 fps for the ambient shimmer at idle.
    // The spring math still runs every RAF so user interaction stays crisp.
    const ACTIVE_INTERVAL_MS = 0
    const IDLE_INTERVAL_MS = 1000 / 32

    // Motion tracker is cheap and always useful (pointer/tilt → lightPos
    // for the WebGL shader when available, plus event wiring for the iOS
    // tilt opt-in flow). Wrapped in try/catch because on hardened mobile
    // contexts (iOS Safari over HTTP, locked-down WebViews) some of the
    // event APIs it touches may be missing — we'd rather lose the shimmer
    // than crash the whole nav, which would bubble to the global error
    // boundary and lock the user out of the app.
    let motion: ReturnType<typeof createMotionTracker> | null = null
    try {
      motion = createMotionTracker(container)
    } catch {
      motion = null
    }

    if (canvas) {
      try {
        renderer = new LiquidGlassRenderer(canvas)
        renderer.init(VERTEX_SHADER, FRAGMENT_SHADER)
      } catch {
        // WebGL init failed — keep the loop alive for pill positioning, just
        // skip the canvas render. Surface the downgrade so the JSX swaps to
        // the CSS fallback overlay on the next render.
        renderer = null
        setCapability('css-fallback')
      }
    }

    // ResizeObserver may be absent in some test environments (jsdom). The
    // visual loop still runs without it — the pill simply won't realign on
    // viewport resize in those contexts.
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            const rect = container.getBoundingClientRect()
            renderer?.resize(rect.width, rect.height)
            navWidthRef.current = rect.width

            // Recalculate pill target so it stays aligned with the active
            // tab after resize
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
        : null
    ro?.observe(container)

    const rect = container.getBoundingClientRect()
    renderer?.resize(rect.width, rect.height)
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
        pillRef.current.style.transform = `translateX(${pillX}px) scaleX(${morphScaleX}) scaleY(${morphScaleY}) skewX(${morphSkewDeg}deg)`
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
      if (!running || contextLost) return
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
        // Render with time=0 so the ambient shimmer is frozen too — render
        // only once after a settle, then skip until the next state change.
        if (renderer && lastRender === 0) {
          renderer.render({
            time: 0,
            lightPos: [0, 0],
            pillX: sx.current,
            pillWidth: sw.current,
            pillHeight: PILL_HEIGHT,
            navRadius: NAV_RADIUS,
            transitionVel: 0,
            pressAmt: 0,
            tintColor: tintColorRef.current,
          })
          lastRender = now
        }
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

      // Decide whether this frame is "active" (user driving the pill) or
      // "idle" (only the ambient shimmer is moving). Idle frames render at
      // ~30 fps to save battery on mobile while keeping the look alive.
      const sxMoving = Math.abs(sx.target - sx.current) > 0.5 || Math.abs(sx.velocity) > 1
      const swMoving = Math.abs(sw.target - sw.current) > 0.5
      const lightPos = motion?.lightPos ?? ([0, 0] as [number, number])
      const interacting =
        d.active || bulge > 0.01 || Math.abs(skew) > 0.01 || Math.abs(lightPos[0]) > 0.02
      const active = sxMoving || swMoving || interacting
      const interval = active ? ACTIVE_INTERVAL_MS : IDLE_INTERVAL_MS

      if (renderer && now - lastRender >= interval) {
        renderer.render({
          time: now / 1000,
          lightPos,
          pillX: sx.current,
          pillWidth: sw.current * (1 + bulge * 0.12 + Math.min(Math.abs(skew) * 0.005, 0.2)),
          pillHeight: PILL_HEIGHT * (1 + bulge * 0.55 - Math.min(Math.abs(skew) * 0.003, 0.12)),
          navRadius: NAV_RADIUS,
          transitionVel: sx.velocity,
          pressAmt: bulge,
          tintColor: tintColorRef.current,
        })
        lastRender = now
      }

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
        lastRender = 0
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
    // Full recovery: recreate the renderer in-place rather than falling back
    // to CSS. iOS Safari kills WebGL contexts when the tab goes to back-
    // ground or under memory pressure — recovery must be invisible.
    const onContextRestored = () => {
      if (!canvas) return
      try {
        renderer?.destroy()
        renderer = new LiquidGlassRenderer(canvas)
        renderer.init(VERTEX_SHADER, FRAGMENT_SHADER)
        const rect = container.getBoundingClientRect()
        renderer.resize(rect.width, rect.height)
        navWidthRef.current = rect.width
        contextLost = false
        lastTime = performance.now()
        lastRender = 0
        if (running && !document.hidden) {
          frame = requestAnimationFrame(loop)
        }
      } catch {
        setCapability('css-fallback')
      }
    }
    if (canvas) {
      canvas.addEventListener('webglcontextlost', onContextLost)
      canvas.addEventListener('webglcontextrestored', onContextRestored)
    }

    return () => {
      running = false
      cancelAnimationFrame(initFrame)
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', onVisibility)
      if (canvas) {
        canvas.removeEventListener('webglcontextlost', onContextLost)
        canvas.removeEventListener('webglcontextrestored', onContextRestored)
      }
      ro?.disconnect()
      motion?.destroy()
      renderer?.destroy()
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
      id="main-nav"
      ref={containerRef}
      role="navigation"
      aria-label="Navigation principale"
      className="bottom-2 md:bottom-6"
      style={NAV_STYLE}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onContextMenu={(e) => {
        e.preventDefault()
      }}
    >
      {/* Pill */}
      <div ref={pillRef} style={PILL_STYLE} />

      {/* WebGL overlay (or animated CSS fallback when WebGL is unavailable) */}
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
      ) : (
        <CssGlassFallback />
      )}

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
            draggable={false}
            aria-label={tab.label}
            aria-current={active ? 'page' : undefined}
            onContextMenu={(e) => {
              e.preventDefault()
            }}
            onDragStart={(e) => {
              e.preventDefault()
            }}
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
            className="relative flex flex-col items-center justify-center focus-visible:ring-2 focus-visible:ring-[var(--c-primary,#7a9e7e)] focus-visible:ring-offset-2 focus-visible:outline-none md:flex-row md:gap-2 md:px-5"
            style={{
              ...ITEM_STYLE,
              position: 'relative',
              zIndex: 1,
              color: INACTIVE_COLOR,
              gap: 2,
              padding: '3px 6px',
              minWidth: 0,
              // flex: 1 distribue la largeur disponible entre les 5 onglets,
              // sinon "Communauté" et "Paramètres" débordent sur un viewport
              // 390px (iPhone) et se chevauchent visuellement.
              flex: '1 1 0%',
            }}
          >
            <span style={{ position: 'relative', display: 'inline-flex', lineHeight: 0 }}>
              <tab.Icon size={22} fill={false} />
              {showBadge ? <NotificationBadgeLive /> : null}
            </span>
            <TabLabel bold={false}>{tab.label}</TabLabel>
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
              className="relative flex flex-col items-center justify-center md:flex-row md:gap-2 md:px-5"
              style={{
                ...ITEM_STYLE,
                color: ACTIVE_COLOR,
                gap: 2,
                padding: '3px 6px',
                minWidth: 0,
                flex: '1 1 0%',
              }}
            >
              <span style={{ position: 'relative', display: 'inline-flex', lineHeight: 0 }}>
                <tab.Icon size={22} fill={true} />
                {showBadge ? <NotificationBadgeLive /> : null}
              </span>
              <TabLabel bold={true}>{tab.label}</TabLabel>
            </div>
          )
        })}
      </div>
    </nav>
  )
}
