/**
 * Génération d'initiales et de couleurs déterministes pour le fallback avatar.
 */

function removeAccents(str: string): string {
  return str.normalize('NFD').replace(/\p{Diacritic}/gu, '')
}

export function getInitials(nom: string): string {
  const trimmed = removeAccents(nom).trim()
  if (!trimmed) return '?'

  // Normaliser les séparateurs : espaces, tirets, apostrophes
  const parts = trimmed.split(/[\s\-']+/).filter(Boolean)

  const first = parts[0]
  const second = parts[1]
  if (first?.charAt(0) && second?.charAt(0)) {
    return (first.charAt(0) + second.charAt(0)).toUpperCase()
  }

  if (first?.length && first.length >= 2) {
    return first.slice(0, 2).toUpperCase()
  }

  if (first?.length === 1) {
    return first.toUpperCase()
  }

  return '?'
}

const INITIALS_GRADIENTS = [
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_+_20)_70%_60%_/_0.25)]',
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_-_15)_70%_55%_/_0.25)]',
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_+_10)_65%_65%_/_0.25)]',
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_-_20)_60%_50%_/_0.25)]',
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_+_5)_75%_58%_/_0.25)]',
  'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_-_5)_68%_62%_/_0.25)]',
]

export function getInitialsBgColor(seed: string): string {
  const fallback =
    'from-[hsl(var(--color-primary)_/_0.25)] to-[hsl(calc(var(--hue-primary)_+_20)_70%_60%_/_0.25)]'
  if (!seed) return fallback
  const hash = seed.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return INITIALS_GRADIENTS[hash % INITIALS_GRADIENTS.length] ?? fallback
}
