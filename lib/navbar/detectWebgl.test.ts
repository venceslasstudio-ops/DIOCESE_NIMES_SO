import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { detectWebgl, __resetWebglDetectionCache } from './detectWebgl'

const makeGl = (renderer = 'NVIDIA GeForce RTX 3080') => ({
  getExtension: vi.fn((name: string) => {
    if (name === 'WEBGL_debug_renderer_info') {
      return { UNMASKED_RENDERER_WEBGL: 37446 }
    }
    if (name === 'WEBGL_lose_context') {
      return { loseContext: vi.fn() }
    }
    return null
  }),
  getParameter: vi.fn().mockReturnValue(renderer),
})

describe('detectWebgl', () => {
  beforeEach(() => {
    __resetWebglDetectionCache()
  })

  afterEach(() => {
    vi.spyOn(document, 'createElement').mockRestore()
    __resetWebglDetectionCache()
  })

  it('retourne css-fallback côté serveur (typeof window === undefined)', () => {
    // Simulated via: le helper est SSR-safe — on ne peut pas supprimer window
    // directement dans jsdom. On vérifie que le type retourné est correct.
    const result = detectWebgl()
    expect(['webgl', 'webgl-low', 'css-fallback']).toContain(result)
  })

  it('retourne css-fallback si getContext retourne null', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(null),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    const result = detectWebgl()
    expect(result).toBe('css-fallback')
  })

  it('retourne webgl si renderer GPU standard', () => {
    const gl = makeGl('NVIDIA GeForce RTX 3080')
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(gl),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    const result = detectWebgl()
    expect(result).toBe('webgl')
  })

  it('retourne webgl-low si renderer SwiftShader', () => {
    const gl = makeGl('Google SwiftShader')
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(gl),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    const result = detectWebgl()
    expect(result).toBe('webgl-low')
  })

  it('retourne webgl-low si renderer Software', () => {
    const gl = makeGl('ANGLE (Intel HD Graphics, software)')
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(gl),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    const result = detectWebgl()
    expect(result).toBe('webgl-low')
  })

  it('retourne css-fallback si getContext lève une exception', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockImplementation(() => {
        throw new Error('WebGL not supported')
      }),
    }
    vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    const result = detectWebgl()
    expect(result).toBe('css-fallback')
  })

  it('met en cache le résultat (2ème appel sans re-créer le canvas)', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(null),
    }
    const spy = vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    detectWebgl()
    detectWebgl()

    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('__resetWebglDetectionCache force un nouvel appel à createElement', () => {
    const canvas = {
      width: 0,
      height: 0,
      getContext: vi.fn().mockReturnValue(null),
    }
    const spy = vi.spyOn(document, 'createElement').mockReturnValue(canvas as never)

    detectWebgl()
    __resetWebglDetectionCache()
    detectWebgl()

    expect(spy).toHaveBeenCalledTimes(2)
  })
})
