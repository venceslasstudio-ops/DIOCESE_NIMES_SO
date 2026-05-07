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

export function detectWebgl(): WebglCapability {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'css-fallback'
  }
  if (cached) return cached

  let canvas: HTMLCanvasElement | null = null
  let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null
  try {
    canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1

    gl =
      (canvas.getContext('webgl2')) ??
      (canvas.getContext('webgl')) ??
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null)

    if (!gl) {
      cached = 'css-fallback'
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
    // Release the probing GL context so the GPU slot is free for the real one.
    try {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      // best-effort
    }
    return cached
  } catch {
    cached = 'css-fallback'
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
}
