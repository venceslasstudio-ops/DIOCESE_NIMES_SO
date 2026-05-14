/**
 * WCAG 2.2 contrast utilities
 * @see https://www.w3.org/TR/WCAG22/#contrast-minimum
 */

export function getRelativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function getContrastRatio(
  fg: [number, number, number],
  bg: [number, number, number],
): number {
  const l1 = getRelativeLuminance(fg)
  const l2 = getRelativeLuminance(bg)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

export function meetsAAA(
  fg: [number, number, number],
  bg: [number, number, number],
  isLargeText = false,
): boolean {
  const ratio = getContrastRatio(fg, bg)
  return isLargeText ? ratio >= 4.5 : ratio >= 7
}

export function hexToRgb(hex: string): [number, number, number] {
  let normalized = hex.replace('#', '')
  // Expand shorthand (e.g. "FFF" → "FFFFFF")
  if (normalized.length === 3) {
    normalized = normalized
      .split('')
      .map((c) => c + c)
      .join('')
  }
  // Ignore alpha channel if present (8-char hex)
  if (normalized.length === 8) {
    normalized = normalized.slice(0, 6)
  }
  const bigint = parseInt(normalized, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return [r, g, b]
}
