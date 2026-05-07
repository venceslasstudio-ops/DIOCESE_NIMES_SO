/**
 * Tracks pointer position (desktop) and device orientation (mobile)
 * to produce a normalized light direction for the shimmer effect.
 * Adapted from clayharmon/webgl-liquid-glass (MIT).
 */

export function createMotionTracker(container: HTMLElement): {
  lightPos: [number, number]
  destroy: () => void
} {
  const lightPos: [number, number] = [0, 0]

  // Smooth towards target to avoid jitter
  const target: [number, number] = [0, 0]
  const LERP = 0.08
  let frame: number

  function tick() {
    lightPos[0] += (target[0] - lightPos[0]) * LERP
    lightPos[1] += (target[1] - lightPos[1]) * LERP
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  // --- Pointer tracking (desktop) ---
  function onPointerMove(e: PointerEvent) {
    const rect = container.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    target[0] = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5)))
    target[1] = Math.max(-1, Math.min(1, -(e.clientY - cy) / (window.innerHeight * 0.5)))
  }
  window.addEventListener('pointermove', onPointerMove, { passive: true })

  // --- Device orientation (mobile) ---
  function onOrientation(e: DeviceOrientationEvent) {
    if (e.gamma == null || e.beta == null) return
    target[0] = Math.max(-1, Math.min(1, e.gamma / 45))
    target[1] = Math.max(-1, Math.min(1, (e.beta - 45) / 45))
  }

  const doe = DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<string>
  }
  if (typeof doe.requestPermission === 'function') {
    doe
      .requestPermission()
      .then((state) => {
        if (state === 'granted') {
          window.addEventListener('deviceorientation', onOrientation, { passive: true })
        }
      })
      .catch(() => undefined)
  } else {
    window.addEventListener('deviceorientation', onOrientation, { passive: true })
  }

  function destroy() {
    cancelAnimationFrame(frame)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('deviceorientation', onOrientation)
  }

  return { lightPos, destroy }
}
