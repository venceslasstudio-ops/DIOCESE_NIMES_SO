import { describe, it, expect } from 'vitest'
import { sanitizeSvg, isSvgSafe } from './sanitize-svg'

const SAFE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="40" fill="blue"/>
</svg>`

const SVG_WITH_SCRIPT = `<svg xmlns="http://www.w3.org/2000/svg">
  <script>alert('xss')</script>
  <circle cx="50" cy="50" r="40"/>
</svg>`

const SVG_WITH_ONLOAD = `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)">
  <circle cx="50" cy="50" r="40"/>
</svg>`

describe('sanitizeSvg', () => {
  it('retourne le SVG safe intact (sans balises dangereuses)', () => {
    const result = sanitizeSvg(SAFE_SVG)
    expect(result).toContain('<circle')
  })

  it('supprime les balises <script>', () => {
    const result = sanitizeSvg(SVG_WITH_SCRIPT)
    expect(result).not.toContain('<script')
    expect(result).not.toContain('alert')
  })

  it('supprime les handlers on* (onload)', () => {
    const result = sanitizeSvg(SVG_WITH_ONLOAD)
    expect(result).not.toContain('onload')
  })

  it('accepte un Buffer et retourne une string', () => {
    const buf = Buffer.from(SAFE_SVG, 'utf8')
    const result = sanitizeSvg(buf)
    expect(typeof result).toBe('string')
    expect(result).toContain('<circle')
  })

  it('est idempotent (double sanitisation = même résultat)', () => {
    const once = sanitizeSvg(SAFE_SVG)
    const twice = sanitizeSvg(once)
    expect(once).toBe(twice)
  })
})

describe('isSvgSafe', () => {
  it('retourne true pour un SVG propre', () => {
    expect(isSvgSafe(SAFE_SVG)).toBe(true)
  })

  it('retourne false si <script> présent', () => {
    expect(isSvgSafe(SVG_WITH_SCRIPT)).toBe(false)
  })

  it('retourne false si handler on* présent', () => {
    expect(isSvgSafe(SVG_WITH_ONLOAD)).toBe(false)
  })

  it('retourne false si javascript: présent', () => {
    const svg = `<svg><a href="javascript:alert(1)"><text>click</text></a></svg>`
    expect(isSvgSafe(svg)).toBe(false)
  })
})
