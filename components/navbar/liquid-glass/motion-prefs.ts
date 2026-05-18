/**
 * Persistent user preference for the navbar tilt (DeviceOrientation) input.
 *
 * iOS Safari requires `DeviceOrientationEvent.requestPermission()` to be
 * called inside a user gesture handler — we therefore expose an explicit
 * opt-in in /parametres/apparence. The result is persisted in localStorage
 * so the motion tracker can decide at boot whether to attach the listener.
 *
 * Chrome (Android + desktop) requires a secure context (HTTPS) for
 * deviceorientation. On HTTP the API is silently unavailable; we surface
 * that to the UI via `isTiltAvailable()`.
 */

const STORAGE_KEY = 'navbar:motion-tilt'

export type TiltPermission = 'granted' | 'denied' | 'unknown'

interface DOEPermissionAPI {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

export function getTiltPermission(): TiltPermission {
  if (typeof window === 'undefined') return 'unknown'
  try {
    const v = window.localStorage.getItem(STORAGE_KEY)
    if (v === 'granted' || v === 'denied') return v
  } catch {
    // localStorage may throw in private mode / blocked storage — fall through.
  }
  return 'unknown'
}

export function setTiltPermission(p: TiltPermission): void {
  if (typeof window === 'undefined') return
  try {
    if (p === 'unknown') window.localStorage.removeItem(STORAGE_KEY)
    else window.localStorage.setItem(STORAGE_KEY, p)
  } catch {
    // best-effort
  }
  if (typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('navbar:tilt-changed', { detail: p }))
  }
}

/**
 * Returns true when the runtime can deliver `deviceorientation` events
 * (event constructor present + secure context on platforms that require it).
 */
export function isTiltAvailable(): boolean {
  if (typeof window === 'undefined') return false
  if (typeof DeviceOrientationEvent === 'undefined') return false
  // Chrome >= 74 + Firefox require secure context; iOS requires it too.
  if (typeof window.isSecureContext === 'boolean' && !window.isSecureContext) {
    return false
  }
  return true
}

/** True when the platform requires an explicit user-gesture permission (iOS 13+). */
export function tiltRequiresPermission(): boolean {
  if (typeof DeviceOrientationEvent === 'undefined') return false
  const api = DeviceOrientationEvent as unknown as DOEPermissionAPI
  return typeof api.requestPermission === 'function'
}

/**
 * Requests permission inside a user-gesture handler. MUST be invoked from
 * a click/touch event handler — iOS rejects otherwise. Persists the result.
 */
export async function requestTiltPermission(): Promise<TiltPermission> {
  if (!isTiltAvailable()) {
    setTiltPermission('denied')
    return 'denied'
  }
  const api = DeviceOrientationEvent as unknown as DOEPermissionAPI
  if (typeof api.requestPermission !== 'function') {
    // Non-iOS platforms — no permission gate, treat as granted.
    setTiltPermission('granted')
    return 'granted'
  }
  try {
    const state = await api.requestPermission()
    const result: TiltPermission = state === 'granted' ? 'granted' : 'denied'
    setTiltPermission(result)
    return result
  } catch {
    setTiltPermission('denied')
    return 'denied'
  }
}
