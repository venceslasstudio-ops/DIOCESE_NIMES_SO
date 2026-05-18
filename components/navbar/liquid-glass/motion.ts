/**
 * Tracks pointer position (desktop) and device orientation (mobile, opt-in)
 * to produce a normalized light direction for the shimmer effect.
 *
 * Mobile note: pointermove does not fire at idle on touch screens, and
 * deviceorientation requires (a) a secure context on Chrome/Firefox and
 * (b) an explicit user-gesture permission on iOS 13+. The shader has a
 * time-driven ambient fallback that keeps the effect alive when no input
 * is available; this tracker is best-effort enrichment on top of that.
 *
 * Adapted from clayharmon/webgl-liquid-glass (MIT).
 */

import { getTiltPermission } from './motion-prefs'

export function createMotionTracker(container: HTMLElement): {
  lightPos: [number, number]
  destroy: () => void
} {
  const lightPos: [number, number] = [0, 0]
  const target: [number, number] = [0, 0]
  const LERP = 0.08
  let frame: number

  function tick() {
    lightPos[0] += (target[0] - lightPos[0]) * LERP
    lightPos[1] += (target[1] - lightPos[1]) * LERP
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  // --- Pointer / touch tracking ---------------------------------------------
  // pointermove covers mouse + active touch drags; pointerdown/touchstart
  // seed the light direction on tap so each interaction triggers shimmer
  // even when no pointermove follows.
  function seedFromClient(clientX: number, clientY: number) {
    const rect = container.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    target[0] = Math.max(-1, Math.min(1, (clientX - cx) / (window.innerWidth * 0.5)))
    target[1] = Math.max(-1, Math.min(1, -(clientY - cy) / (window.innerHeight * 0.5)))
  }
  function onPointerMove(e: PointerEvent) {
    seedFromClient(e.clientX, e.clientY)
  }
  function onPointerDown(e: PointerEvent) {
    seedFromClient(e.clientX, e.clientY)
  }
  function onTouchStart(e: TouchEvent) {
    const t = e.touches[0]
    if (t) seedFromClient(t.clientX, t.clientY)
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', onPointerDown, { passive: true })
  window.addEventListener('touchstart', onTouchStart, { passive: true })

  // --- Device orientation (opt-in via /parametres/apparence) ----------------
  function onOrientation(e: DeviceOrientationEvent) {
    if (e.gamma == null || e.beta == null) return
    target[0] = Math.max(-1, Math.min(1, e.gamma / 45))
    target[1] = Math.max(-1, Math.min(1, (e.beta - 45) / 45))
  }
  let orientationAttached = false
  function attachOrientation() {
    if (orientationAttached) return
    window.addEventListener('deviceorientation', onOrientation, { passive: true })
    orientationAttached = true
  }
  function detachOrientation() {
    if (!orientationAttached) return
    window.removeEventListener('deviceorientation', onOrientation)
    orientationAttached = false
  }

  // Attach immediately on platforms that don't require explicit permission
  // (Android Chrome over HTTPS, desktop browsers). On iOS the listener does
  // nothing without prior permission, so we only attach when granted.
  //
  // IMPORTANT : on iOS Safari over plain HTTP, `DeviceOrientationEvent` is
  // not defined as a global at all — referencing it without a `typeof` guard
  // throws `ReferenceError: Can't find variable: DeviceOrientationEvent`,
  // which crashes the navbar mount and falls into the global error boundary.
  if (typeof DeviceOrientationEvent !== 'undefined') {
    const doe = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<string>
    }
    const needsPermission = typeof doe.requestPermission === 'function'
    if (!needsPermission) {
      attachOrientation()
    } else if (getTiltPermission() === 'granted') {
      attachOrientation()
    }
  }

  // Re-evaluate when the user toggles the pref in /parametres/apparence
  function onTiltChanged(e: Event) {
    const detail = (e as CustomEvent<string>).detail
    if (detail === 'granted') attachOrientation()
    else detachOrientation()
  }
  window.addEventListener('navbar:tilt-changed', onTiltChanged)

  function destroy() {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('touchstart', onTouchStart)
    detachOrientation()
    window.removeEventListener('navbar:tilt-changed', onTiltChanged)
  }

  return { lightPos, destroy }
}
