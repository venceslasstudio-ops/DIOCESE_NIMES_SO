import { describe, it, expect } from 'vitest'
import { getContrastRatio, hexToRgb, meetsAAA } from '@/lib/a11y/contrast'

const TOKEN_PAIRS: { name: string; fg: string; bg: string; isLargeText?: boolean }[] = [
  { name: 'foreground / background', fg: '#e1e5df', bg: '#181c19' },
  { name: 'muted-foreground / background', fg: '#9caaa0', bg: '#181c19' },
  { name: 'primary-foreground / primary', fg: '#111111', bg: '#84a888' },
  { name: 'secondary-foreground / secondary', fg: '#e1e5df', bg: '#35453b' },
  { name: 'destructive-foreground / destructive', fg: '#e1e5df', bg: '#991b1b', isLargeText: true },
  { name: 'accent-foreground / accent', fg: '#111111', bg: '#84a888' },
  { name: 'card-foreground / card', fg: '#2c3b31', bg: '#e1e5df' },
  { name: 'popover-foreground / popover', fg: '#2c3b31', bg: '#e1e5df' },
]

const LIGHT_PAIRS: { name: string; fg: string; bg: string; isLargeText?: boolean }[] = [
  { name: 'light: foreground / background', fg: '#181c19', bg: '#fafaf8' },
  { name: 'light: muted-foreground / background', fg: '#3d4d42', bg: '#fafaf8' },
  { name: 'light: primary-foreground / primary', fg: '#111111', bg: '#84a888' },
  { name: 'light: secondary-foreground / secondary', fg: '#181c19', bg: '#d5ddd7' },
  {
    name: 'light: destructive-foreground / destructive',
    fg: '#fafaf8',
    bg: '#dc2626',
    isLargeText: true,
  },
  { name: 'light: accent-foreground / accent', fg: '#111111', bg: '#84a888' },
  { name: 'light: card-foreground / card', fg: '#e1e5df', bg: '#2c3b31' },
  { name: 'light: popover-foreground / popover', fg: '#e1e5df', bg: '#2c3b31' },
]

function assertAAA(fg: string, bg: string, isLargeText = false) {
  const ratio = getContrastRatio(hexToRgb(fg), hexToRgb(bg))
  const min = isLargeText ? 4.5 : 7
  return { ratio, pass: ratio >= min }
}

describe('contrast tokens — dark mode', () => {
  for (const { name, fg, bg, isLargeText } of TOKEN_PAIRS) {
    it(`${name} meets AAA (${isLargeText ? 'large' : 'normal'} text)`, () => {
      const { ratio, pass } = assertAAA(fg, bg, isLargeText)
      expect(pass, `ratio ${ratio.toFixed(2)}:1 for ${name}`).toBe(true)
    })
  }
})

describe('contrast tokens — light mode', () => {
  for (const { name, fg, bg, isLargeText } of LIGHT_PAIRS) {
    it(`${name} meets AAA (${isLargeText ? 'large' : 'normal'} text)`, () => {
      const { ratio, pass } = assertAAA(fg, bg, isLargeText)
      expect(pass, `ratio ${ratio.toFixed(2)}:1 for ${name}`).toBe(true)
    })
  }
})

describe('contrast utility functions', () => {
  it('hexToRgb parses full hex', () => {
    expect(hexToRgb('#ffffff')).toEqual([255, 255, 255])
    expect(hexToRgb('#000000')).toEqual([0, 0, 0])
    expect(hexToRgb('#84a888')).toEqual([132, 168, 136])
  })

  it('hexToRgb parses shorthand hex', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255])
    expect(hexToRgb('#000')).toEqual([0, 0, 0])
  })

  it('hexToRgb strips alpha channel', () => {
    expect(hexToRgb('#ffffffff')).toEqual([255, 255, 255])
  })

  it('getContrastRatio white/black = 21', () => {
    expect(getContrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 1)
  })

  it('meetsAAA returns true for 7:1+', () => {
    expect(meetsAAA([255, 255, 255], [0, 0, 0])).toBe(true)
  })

  it('meetsAAA returns false for low contrast', () => {
    expect(meetsAAA([200, 200, 200], [255, 255, 255])).toBe(false)
  })

  it('meetsAAA large text uses 4.5 threshold', () => {
    // [100,100,100] vs white has ratio ~5.9 (between 4.5 and 7)
    expect(meetsAAA([100, 100, 100], [255, 255, 255], true)).toBe(true)
    expect(meetsAAA([100, 100, 100], [255, 255, 255], false)).toBe(false)
  })
})
