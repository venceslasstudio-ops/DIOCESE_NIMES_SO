/**
 * Helpers de bas niveau pour compiler/lier un programme WebGL et binder
 * un quad plein ecran. Volontairement minimal — pas de class, pas d'abstraction.
 */

export type GLContext = WebGLRenderingContext | WebGL2RenderingContext

export function compileShader(gl: GLContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('createShader returned null')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? 'unknown error'
    gl.deleteShader(shader)
    throw new Error(`Shader compile error: ${info}`)
  }
  return shader
}

export function linkProgram(
  gl: GLContext,
  vertexSrc: string,
  fragmentSrc: string,
): WebGLProgram {
  const program = gl.createProgram()
  // createProgram returns WebGLProgram in modern types but can fail at runtime
  // (out of memory, lost context). Guard explicitly.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!program) throw new Error('createProgram returned null')
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSrc)
  gl.attachShader(program, vs)
  gl.attachShader(program, fs)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) ?? 'unknown error'
    gl.deleteProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    throw new Error(`Program link error: ${info}`)
  }
  // Les shaders peuvent etre supprimes apres link (le programme garde une ref).
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  return program
}

export function createFullscreenQuad(gl: GLContext): WebGLBuffer {
  const buffer = gl.createBuffer()
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!buffer) throw new Error('createBuffer returned null')
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
    gl.STATIC_DRAW,
  )
  return buffer
}

/**
 * Lit `--color-primary` ou `--color-accent` du root et retourne RGB 0..1.
 * Supporte #rgb / #rrggbb / #rrggbbaa et rgb()/rgba() avec virgules ou espaces.
 * Pour les autres formes (oklch, hsl, color-mix, ...) on tente une coercion
 * via le canvas — couvre tout ce que le navigateur sait parser.
 */
export function readCssColor(varName: string, fallback: [number, number, number]): [number, number, number] {
  if (typeof window === 'undefined') return fallback
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  if (!raw) return fallback

  // #rgb, #rgba, #rrggbb, #rrggbbaa
  const hex = /^#([0-9a-f]{3,8})$/i.exec(raw)
  if (hex?.[1]) {
    const h = hex[1]
    if (h.length === 3 || h.length === 4) {
      const c0 = h.charAt(0)
      const c1 = h.charAt(1)
      const c2 = h.charAt(2)
      const r = parseInt(c0 + c0, 16)
      const g = parseInt(c1 + c1, 16)
      const b = parseInt(c2 + c2, 16)
      return [r / 255, g / 255, b / 255]
    }
    if (h.length === 6 || h.length === 8) {
      const n = parseInt(h.slice(0, 6), 16)
      return [((n >> 16) & 0xff) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255]
    }
  }

  // rgb(r,g,b) / rgb(r g b) / rgba(r,g,b,a) — separators tolerated.
  const rgb = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)/i.exec(raw)
  if (rgb?.[1] && rgb[2] && rgb[3]) {
    return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255]
  }

  // Last resort: let the browser parse via canvas 2D. Handles oklch/hsl/color-mix.
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 1
    const ctx = c.getContext('2d')
    if (!ctx) return fallback
    ctx.fillStyle = '#000'
    ctx.fillStyle = raw
    const computed = ctx.fillStyle
    if (typeof computed === 'string') {
      const m = /^#([0-9a-f]{6})$/i.exec(computed)
      if (m?.[1]) {
        const n = parseInt(m[1], 16)
        return [((n >> 16) & 0xff) / 255, ((n >> 8) & 0xff) / 255, (n & 0xff) / 255]
      }
      const r2 = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(computed)
      if (r2?.[1] && r2[2] && r2[3]) {
        return [Number(r2[1]) / 255, Number(r2[2]) / 255, Number(r2[3]) / 255]
      }
    }
  } catch {
    // ignore
  }
  return fallback
}
