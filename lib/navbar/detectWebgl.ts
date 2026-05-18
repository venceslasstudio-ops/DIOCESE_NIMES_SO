/**
 * Detection des capacites WebGL de l'appareil pour decider du rendu navbar :
 * `webgl` (canvas anime), `webgl-low` (canvas anime simplifie) ou
 * `css-fallback` (effet backdrop-filter pur).
 *
 * SSR-safe : retourne toujours `'css-fallback'` cote serveur.
 */

export type WebglCapability = 'webgl' | 'webgl-low' | 'css-fallback'

let cached: WebglCapability | null = null

const LOW_GPU_HINTS = ['swiftshader', 'software', 'llvmpipe', 'microsoft basic']
const SESSION_KEY = 'navbar:webgl-capability'

function readSessionCache(): WebglCapability | null {
  try {
    const v = window.sessionStorage.getItem(SESSION_KEY)
    if (v === 'webgl' || v === 'webgl-low' || v === 'css-fallback') return v
  } catch {
    // sessionStorage may be unavailable (private mode, blocked)
  }
  return null
}

function writeSessionCache(cap: WebglCapability): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, cap)
  } catch {
    // best-effort
  }
}

export function detectWebgl(): WebglCapability {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'css-fallback'
  }
  if (cached) return cached
  const session = readSessionCache()
  if (session) {
    cached = session
    return cached
  }

  let canvas: HTMLCanvasElement | null = null
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  try {
    canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    gl =
      canvas.getContext('webgl2') ??
      canvas.getContext('webgl') ??
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null)

    if (!gl) {
      cached = 'css-fallback'
      writeSessionCache(cached)
      return cached
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info')
    let renderer = ''
    if (debugInfo) {
      const raw: unknown = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
      renderer = typeof raw === 'string' ? raw.toLowerCase() : ''
    }

    const isLow = LOW_GPU_HINTS.some((hint) => renderer.includes(hint))
    cached = isLow ? 'webgl-low' : 'webgl'
    writeSessionCache(cached)
    // Release the probing GL context so the GPU slot is free for the real one.
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      // best-effort
    }
    return cached
  } catch {
    cached = 'css-fallback'
    writeSessionCache(cached)
    return cached
  } finally {
    try {
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      // best-effort
    }
    canvas = null
  }
}

/** Reset cache (tests uniquement). */
export function __resetWebglDetectionCache(): void {
  cached = null
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(SESSION_KEY)
    } catch {
      // best-effort
    }
  }
}
