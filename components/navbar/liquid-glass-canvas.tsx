'use client'

import { useEffect, useRef, useState } from 'react'

import { createFullscreenQuad, linkProgram, readCssColor, type GLContext } from './liquid-glass/program'
import { FRAGMENT_SHADER, VERTEX_SHADER } from './liquid-glass/shaders'

interface Props {
  /** Mode degrade : reduit l'intensite de l'animation. */
  lowPower?: boolean
  /** Callback declenche si le canvas detecte une perte de perf — bascule vers fallback. */
  onDegrade?: () => void
  className?: string
}

const SLOW_FRAME_MS = 30
// Fenetre glissante : N slow frames sur WINDOW_SIZE => degrade.
const SLOW_FRAME_THRESHOLD = 8
const SLOW_FRAME_WINDOW = 30
const FALLBACK_PRIMARY: [number, number, number] = [0.478, 0.62, 0.494] // #7A9E7E
const FALLBACK_ACCENT: [number, number, number] = [0.475, 0.663, 0.627] // #79A9A0

export function LiquidGlassCanvas({ lowPower = false, onDegrade, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const onDegradeRef = useRef(onDegrade)
  const lowPowerRef = useRef(lowPower)
  const reducedMotionRef = useRef(false)
  const [, forceFallback] = useState(0)

  // Sync refs without re-running the GL effect.
  onDegradeRef.current = onDegrade
  lowPowerRef.current = lowPower

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionRef.current = mq.matches
    const update = () => {
      reducedMotionRef.current = mq.matches
    }
    mq.addEventListener('change', update)
    return () => { mq.removeEventListener('change', update); }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    let gl: GLContext | null = null
    try {
      gl =
        (canvas.getContext('webgl2')) ??
        (canvas.getContext('webgl'))
    } catch {
      onDegradeRef.current?.()
      return
    }
    if (!gl) {
      onDegradeRef.current?.()
      return
    }

    let program: WebGLProgram | null = null
    let buffer: WebGLBuffer | null = null
    const releaseGl = () => {
      try {
        if (program) glCtx.deleteProgram(program)
        if (buffer) glCtx.deleteBuffer(buffer)
        glCtx.getExtension('WEBGL_lose_context')?.loseContext()
      } catch {
        // best-effort cleanup
      }
    }
    const glCtx = gl
    try {
      program = linkProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER)
      buffer = createFullscreenQuad(gl)
    } catch {
      releaseGl()
      onDegradeRef.current?.()
      return
    }

    gl.useProgram(program)
    const aPosition = gl.getAttribLocation(program, 'a_position')
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(aPosition)
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0)

    const uResolution = gl.getUniformLocation(program, 'u_resolution')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uPointer = gl.getUniformLocation(program, 'u_pointer')
    const uColorPrimary = gl.getUniformLocation(program, 'u_colorPrimary')
    const uColorAccent = gl.getUniformLocation(program, 'u_colorAccent')
    const uIntensity = gl.getUniformLocation(program, 'u_intensity')

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    const getDpr = () => Math.min(window.devicePixelRatio || 1, 2)
    const resize = () => {
      const dpr = getDpr()
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr))
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr))
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        glCtx.viewport(0, 0, w, h)
      }
    }
    resize()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(canvas)

    const pointer = { x: 0.5, y: 0.5 }
    const onPointer = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = (event.clientX - rect.left) / Math.max(1, rect.width)
      pointer.y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height)
    }
    // Scope pointer events to the canvas itself — listeners on `window` cause
    // `getBoundingClientRect()` thrash at pointer rate.
    canvas.addEventListener('pointermove', onPointer, { passive: true })
    canvas.addEventListener('pointerenter', onPointer, { passive: true })

    let raf = 0
    let last = performance.now()
    const slowWindow: boolean[] = []
    let slowCount = 0
    let degraded = false
    let contextLost = false
    const start = performance.now()

    const baseColor = readCssColor('--color-primary', FALLBACK_PRIMARY)
    const accentColor = readCssColor('--color-accent', FALLBACK_ACCENT)

    const degrade = () => {
      if (degraded) return
      degraded = true
      onDegradeRef.current?.()
    }

    const tick = () => {
      if (degraded || contextLost) return
      if (document.hidden) return // visibilitychange relaunches

      const now = performance.now()
      const delta = now - last
      last = now

      // Sliding-window slow-frame counter — tolerates GC bursts.
      const isSlow = delta > SLOW_FRAME_MS
      slowWindow.push(isSlow)
      if (isSlow) slowCount += 1
      if (slowWindow.length > SLOW_FRAME_WINDOW) {
        if (slowWindow.shift()) slowCount -= 1
      }
      if (slowCount >= SLOW_FRAME_THRESHOLD) {
        degrade()
        return
      }

      const intensity = reducedMotionRef.current ? 0 : lowPowerRef.current ? 0.45 : 1.0

      glCtx.clearColor(0, 0, 0, 0)
      glCtx.clear(glCtx.COLOR_BUFFER_BIT)
      glCtx.uniform2f(uResolution, canvas.width, canvas.height)
      glCtx.uniform1f(uTime, (now - start) / 1000)
      glCtx.uniform2f(uPointer, pointer.x, pointer.y)
      glCtx.uniform3f(uColorPrimary, baseColor[0], baseColor[1], baseColor[2])
      glCtx.uniform3f(uColorAccent, accentColor[0], accentColor[1], accentColor[2])
      glCtx.uniform1f(uIntensity, intensity)
      glCtx.drawArrays(glCtx.TRIANGLES, 0, 6)

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) cancelAnimationFrame(raf)
        raf = 0
        return
      }
      if (degraded || contextLost) return
      last = performance.now() // reset baseline so resume frame isn't flagged slow
      if (raf) cancelAnimationFrame(raf)
      raf = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', onVisibility)

    const onContextLost = (e: Event) => {
      e.preventDefault() // mandatory: tells the browser we want a restore event
      contextLost = true
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }
    const onContextRestored = () => {
      // Cannot recompile in place — bounce to CSS fallback. Cheaper, reliable.
      contextLost = false
      degrade()
      // Force the parent to re-render via a state bump (not strictly needed
      // because onDegrade already calls setCapability, but harmless).
      forceFallback((n) => n + 1)
    }
    canvas.addEventListener('webglcontextlost', onContextLost)
    canvas.addEventListener('webglcontextrestored', onContextRestored)

    return () => {
      if (raf) cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('pointerenter', onPointer)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      document.removeEventListener('visibilitychange', onVisibility)
      ro?.disconnect()
      try {
        releaseGl()
      } catch {
        // best-effort cleanup
      }
    }
    // Effect intentionally has empty deps: behavior knobs flow through refs so
    // toggling reduced-motion / low-power doesn't tear down the GL context.
     
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className ?? 'pointer-events-none absolute inset-0 h-full w-full'}
    />
  )
}
