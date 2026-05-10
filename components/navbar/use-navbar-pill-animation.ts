'use client'

import { useCallback, useEffect, useRef, type RefObject } from 'react'

import type { WebglCapability } from '@/lib/navbar/detectWebgl'

import { createMotionTracker } from './liquid-glass/motion'
import { LiquidGlassRenderer, parseColor } from './liquid-glass/program'
import { VERTEX_SHADER, FRAGMENT_SHADER } from './liquid-glass/shaders'
import { createSpring, updateSpring } from './liquid-glass/spring'
import { getActivePath, subscribeActivePath } from './navbar-active-store'
import {
  ACTIVE_COLOR,
  DRAG_THRESHOLD,
  NAV_HEIGHT,
  NAV_RADIUS,
  PILL_HEIGHT,
  TABS,
  VEL_SMOOTHING,
  activeIndexFromPath,
  emptyDrag,
  type DragState,
} from './navbar-shell-config'

interface Args {
  containerRef: RefObject<HTMLElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  pillRef: RefObject<HTMLDivElement | null>
  activeClipRef: RefObject<HTMLDivElement | null>
  itemRefs: RefObject<(HTMLAnchorElement | null)[]>
  capability: WebglCapability
  setCapability: (c: WebglCapability) => void
}

export interface PillPointerHandlers {
  handlePointerDown: (e: React.PointerEvent<HTMLElement>) => void
  handlePointerMove: (e: React.PointerEvent<HTMLElement>) => void
  handlePointerUp: (e: React.PointerEvent<HTMLElement>) => void
}

export function useNavbarPillAnimation({
  containerRef,
  canvasRef,
  pillRef,
  activeClipRef,
  itemRefs,
  capability,
  setCapability,
}: Args): PillPointerHandlers {
  const useWebgl = capability === 'webgl' || capability === 'webgl-low'

  const springX = useRef(createSpring(0))
  const springW = useRef(createSpring(0))
  const springSkew = useRef(createSpring(0))
  const springBulge = useRef(createSpring(0))

  const activeRef = useRef(activeIndexFromPath(getActivePath()))
  const initializedRef = useRef(false)
  const visualTargetRef = useRef(activeRef.current)
  const tintColorRef = useRef<[number, number, number]>(parseColor(ACTIVE_COLOR))
  const navWidthRef = useRef(0)
  const drag = useRef<DragState>(emptyDrag())
  const reducedMotionRef = useRef(false)

  // Snap pill to current active tab using whatever DOM is already laid out.
  const syncPillToActive = useCallback(
    (snapToCurrent: boolean) => {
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
      if (snapToCurrent || !initializedRef.current) {
        springX.current.current = x
        springW.current.current = w
        initializedRef.current = true
      }
      visualTargetRef.current = idx
    },
    [containerRef, itemRefs],
  )

  // Subscribe to the external path store so route changes (and optimistic
  // pending paths) drive pill movement imperatively, without re-rendering
  // the parent NavbarShell.
  useEffect(() => {
    const update = () => {
      activeRef.current = activeIndexFromPath(getActivePath())
      syncPillToActive(false)
    }
    update()
    return subscribeActivePath(update)
  }, [syncPillToActive])

  // prefers-reduced-motion observer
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

  // WebGL renderer + RAF loop. Mounted once per capability transition; the
  // canvas itself is never destroyed across navigation because nothing in
  // this hook subscribes to React state that changes per route.
  useEffect(() => {
    if (!useWebgl) return
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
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

      // Fade inactive items where the pill covers them, to avoid the
      // regular-weight ghost peeking out from under the semibold active
      // label. Fade inner children only — leaving the <a> visible keeps the
      // focus-visible ring intact for keyboard users.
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
      for (const btn of itemRefsSnapshot) {
        if (!btn) continue
        for (const child of Array.from(btn.children)) {
          ;(child as HTMLElement).style.opacity = ''
        }
      }
    }
  }, [useWebgl, canvasRef, containerRef, pillRef, activeClipRef, itemRefs, setCapability])

  // Pointer / drag handlers
  const findTabAt = useCallback(
    (clientX: number, clientY: number): number => {
      for (let i = 0; i < itemRefs.current.length; i++) {
        const btn = itemRefs.current[i]
        if (!btn) continue
        const r = btn.getBoundingClientRect()
        if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
          return i
        }
      }
      return -1
    },
    [itemRefs],
  )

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
  }, [containerRef, itemRefs])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const container = containerRef.current
      if (!container) return
      const tabIdx = findTabAt(e.clientX, e.clientY)
      if (tabIdx < 0) return

      const pressedItem = TABS[tabIdx]
      if (!pressedItem) return

      // Do NOT setPointerCapture here. Capturing the pointer on `pointerdown`
      // re-targets the subsequent `click` event to the capturing element
      // (<nav>), so the <Link>'s onClick never fires and Next.js never
      // performs client-side navigation. Capture is deferred to pointermove,
      // once an actual drag (DRAG_THRESHOLD exceeded) is detected.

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
    [containerRef, itemRefs, findTabAt],
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current
      if (!d.active || e.pointerId !== d.pointerId) return
      const container = containerRef.current
      if (!container) return
      const cRect = container.getBoundingClientRect()
      const dx = e.clientX - d.startPointerX

      if (!d.moved && Math.abs(dx) > DRAG_THRESHOLD) {
        d.moved = true
        // Capture only now — once we know it's a drag, not a tap. This keeps
        // the click event on the underlying <Link> for taps while still
        // letting drag motion follow the finger if it leaves the nav.
        try {
          container.setPointerCapture(d.pointerId)
        } catch {
          // best-effort
        }
      }
      if (d.moved) {
        d.currentX = d.pillStartX + dx
        const halfW = springW.current.current / 2
        d.currentX = Math.max(halfW + 8, Math.min(cRect.width - halfW - 8, d.currentX))
      }
      const rawVel = e.clientX - d.prevX
      d.velocity = d.velocity * (1 - VEL_SMOOTHING) + rawVel * VEL_SMOOTHING
      d.prevX = e.clientX
    },
    [containerRef],
  )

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
    [containerRef, itemRefs, findNearestTab],
  )

  return { handlePointerDown, handlePointerMove, handlePointerUp }
}
