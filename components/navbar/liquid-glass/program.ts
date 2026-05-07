/**
 * WebGL helpers and renderer for the Liquid Glass effect.
 * Adapted from clayharmon/webgl-liquid-glass (MIT).
 */

export type GLContext = WebGLRenderingContext | WebGL2RenderingContext

export interface RenderParams {
  time: number
  lightPos: [number, number]
  pillX: number
  pillWidth: number
  pillHeight: number
  navRadius: number
  transitionVel: number
  pressAmt: number
  tintColor: [number, number, number]
}

function compileShader(gl: GLContext, type: number, source: string): WebGLShader {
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

function linkProgram(gl: GLContext, vertexSrc: string, fragmentSrc: string): WebGLProgram {
  const program = gl.createProgram()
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
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  return program
}

const UNIFORM_NAMES = [
  'u_resolution',
  'u_time',
  'u_lightPos',
  'u_pillX',
  'u_pillWidth',
  'u_pillHeight',
  'u_navRadius',
  'u_transitionVel',
  'u_pressAmt',
  'u_tintColor',
] as const

export class LiquidGlassRenderer {
  private gl: WebGLRenderingContext
  private program: WebGLProgram
  private uniforms: Record<string, WebGLUniformLocation | null>

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      alpha: true,
      antialias: true,
    })
    if (!gl) throw new Error('WebGL not supported')
    this.gl = gl

    // We need to import shaders dynamically to avoid SSR issues.
    // The caller must pass shader source strings.
    this.program = null as unknown as WebGLProgram
    this.uniforms = {}
  }

  init(vertexSrc: string, fragmentSrc: string) {
    const { gl } = this
    const program = linkProgram(gl, vertexSrc, fragmentSrc)
    this.program = program

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const aPos = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(aPos)
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

    for (const name of UNIFORM_NAMES) {
      this.uniforms[name] = gl.getUniformLocation(program, name)
    }

    gl.useProgram(program)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.clearColor(0, 0, 0, 0)
  }

  resize(width: number, height: number): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const canvas = this.gl.canvas as HTMLCanvasElement
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    this.gl.viewport(0, 0, canvas.width, canvas.height)
  }

  render(params: RenderParams): void {
    const { gl, uniforms } = this
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.uniform2f(uniforms.u_resolution ?? null, gl.canvas.width, gl.canvas.height)
    gl.uniform1f(uniforms.u_time ?? null, params.time)
    gl.uniform2f(uniforms.u_lightPos ?? null, params.lightPos[0], params.lightPos[1])
    gl.uniform1f(uniforms.u_pillX ?? null, params.pillX * dpr)
    gl.uniform1f(uniforms.u_pillWidth ?? null, params.pillWidth * dpr)
    gl.uniform1f(uniforms.u_pillHeight ?? null, params.pillHeight * dpr)
    gl.uniform1f(uniforms.u_navRadius ?? null, params.navRadius * dpr)
    gl.uniform1f(uniforms.u_transitionVel ?? null, params.transitionVel)
    gl.uniform1f(uniforms.u_pressAmt ?? null, params.pressAmt)
    gl.uniform3f(
      uniforms.u_tintColor ?? null,
      params.tintColor[0],
      params.tintColor[1],
      params.tintColor[2],
    )

    gl.drawArrays(gl.TRIANGLES, 0, 6)
  }

  destroy(): void {
    this.gl.deleteProgram(this.program)
    const ext = this.gl.getExtension('WEBGL_lose_context')
    ext?.loseContext()
  }
}

let _parseCtx: CanvasRenderingContext2D | null = null

export function parseColor(color: string): [number, number, number] {
  if (typeof document === 'undefined') return [0, 0, 0]
  _parseCtx ??= document.createElement('canvas').getContext('2d')
  if (!_parseCtx) return [0, 0, 0]
  _parseCtx.fillStyle = '#000'
  _parseCtx.fillStyle = color
  const c = _parseCtx.fillStyle
  if (c.startsWith('#')) {
    return [
      parseInt(c.slice(1, 3), 16) / 255,
      parseInt(c.slice(3, 5), 16) / 255,
      parseInt(c.slice(5, 7), 16) / 255,
    ]
  }
  const m = c.match(/[\d.]+/g)
  if (m && m.length >= 3) {
    return [Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255]
  }
  return [1, 1, 1]
}
