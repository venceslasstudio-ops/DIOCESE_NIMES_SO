'use client'

import { useEffect, useRef } from 'react'

/**
 * AmbientField — full-bleed WebGL dot-matrix particle field.
 *
 * Design.md spec: dot-matrix particle field, sparse orange, breathing pulse,
 * pointer-reactive drift. CSS gradient fallback when WebGL is unavailable.
 */
export function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fallbackRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const prefersReduced =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const ctx = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    })
    if (!ctx) {
      if (fallbackRef.current) fallbackRef.current.style.opacity = '1'
      return
    }
    const gl: WebGLRenderingContext = ctx

    let raf = 0
    let mouseX = 0.5
    let mouseY = 0.5
    let targetMouseX = 0.5
    let targetMouseY = 0.5
    const startTime = performance.now()

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      canvas.width = Math.max(1, Math.floor(w * dpr))
      canvas.height = Math.max(1, Math.floor(h * dpr))
      gl.viewport(0, 0, canvas.width, canvas.height)
    }

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      targetMouseX = (e.clientX - rect.left) / rect.width
      targetMouseY = 1 - (e.clientY - rect.top) / rect.height
    }

    window.addEventListener('resize', resize)
    window.addEventListener('pointermove', onPointer, { passive: true })
    resize()

    const vsSource = `
      attribute vec2 a_position;
      void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
    `

    const fsSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_breath;

      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        vec2 aspectUV = uv;
        aspectUV.x *= u_resolution.x / u_resolution.y;

        vec2 drift = (u_mouse - 0.5) * 0.04;
        vec2 p = aspectUV + drift;

        float gridSize = 36.0;
        vec2 grid = floor(p * gridSize);
        vec2 cell = fract(p * gridSize) - 0.5;

        float cellSeed = hash(grid);
        float phase = cellSeed * 6.2831;

        float gate = step(0.62, cellSeed);

        float dotDist = length(cell);
        float dotMask = smoothstep(0.08, 0.0, dotDist);

        float twinkle = 0.5 + 0.5 * sin(u_time * 0.4 + phase);
        float breath = u_breath;

        float vert = smoothstep(-0.2, 0.7, uv.y);
        float horiz = smoothstep(0.0, 0.35, uv.x) * smoothstep(1.0, 0.65, uv.x);
        float depth = mix(0.35, 1.0, vert * horiz);

        vec3 canvas = vec3(0.110, 0.196, 0.176);
        vec3 orange = vec3(0.922, 0.710, 0.322);
        vec3 sage = vec3(0.635, 0.760, 0.701);

        vec3 dotColor = mix(orange, sage, step(0.92, cellSeed));

        float intensity = dotMask * gate * twinkle * breath * depth * 1.4;

        float haze = hash(grid + u_time * 0.01) * 0.018;

        vec3 color = canvas + dotColor * intensity + vec3(haze);
        gl_FragColor = vec4(color, 1.0);
      }
    `

    const compile = (type: number, source: string): WebGLShader | null => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn('Shader compile error:', gl.getShaderInfoLog(shader))
        gl.deleteShader(shader)
        return null
      }
      return shader
    }

    const vs = compile(gl.VERTEX_SHADER, vsSource)
    const fs = compile(gl.FRAGMENT_SHADER, fsSource)
    if (!vs || !fs) {
      if (fallbackRef.current) fallbackRef.current.style.opacity = '1'
      return
    }

    const program = gl.createProgram()
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn('Program link error:', gl.getProgramInfoLog(program))
      if (fallbackRef.current) fallbackRef.current.style.opacity = '1'
      return
    }
    gl.useProgram(program)

    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1])
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW)
    const posLoc = gl.getAttribLocation(program, 'a_position')
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(program, 'u_resolution')
    const uTime = gl.getUniformLocation(program, 'u_time')
    const uMouse = gl.getUniformLocation(program, 'u_mouse')
    const uBreath = gl.getUniformLocation(program, 'u_breath')

    const render = (): void => {
      const now = performance.now()
      const t = (now - startTime) / 1000

      mouseX += (targetMouseX - mouseX) * 0.04
      mouseY += (targetMouseY - mouseY) * 0.04

      const breath = prefersReduced ? 0.85 : 0.7 + 0.3 * (0.5 + 0.5 * Math.sin((t * Math.PI) / 2))

      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, t)
      gl.uniform2f(uMouse, mouseX, mouseY)
      gl.uniform1f(uBreath, breath)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      if (!prefersReduced) {
        raf = requestAnimationFrame(render)
      }
    }

    render()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      style={{ contain: 'strict' }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full"
        style={{ display: 'block' }}
      />
      {/* CSS fallback when WebGL unavailable */}
      <div
        ref={fallbackRef}
        className="absolute inset-0 opacity-0 transition-opacity duration-500"
        style={{
          backgroundColor: '#1c322d',
          backgroundImage: [
            'radial-gradient(circle at 18% 22%, rgba(235,181,82,0.16), transparent 36%)',
            'radial-gradient(circle at 78% 14%, rgba(235,181,82,0.10), transparent 32%)',
            'radial-gradient(circle at 38% 78%, rgba(162,194,179,0.10), transparent 40%)',
            'radial-gradient(circle at 88% 68%, rgba(235,181,82,0.08), transparent 36%)',
          ].join(','),
        }}
      />
    </div>
  )
}
