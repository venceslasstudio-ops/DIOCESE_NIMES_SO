import type { AppearancePrefs } from './schema'

/**
 * Applique immédiatement les préférences d'apparence sur <html>.
 * Appelé côté client par AppearanceProvider après chaque PATCH.
 * N'affecte jamais la Navbar (pas de re-render React — dataset seulement).
 */
export function applyAppearanceToDOM(prefs: Partial<AppearancePrefs>): void {
  if (typeof document === 'undefined') return
  const html = document.documentElement

  if (prefs.theme !== undefined) {
    // Dark mode EN PAUSE (DESIGN.md A7) : la préférence est persistée
    // (cookie/DB) pour réactivation future, mais le DOM reste en light.
    html.dataset.theme = 'light'
    html.classList.remove('dark')
  }

  if (prefs.textSize !== undefined) {
    html.dataset.textSize = String(prefs.textSize)
  }

  if (prefs.density !== undefined) {
    html.dataset.density = prefs.density
  }

  if (prefs.reducedMotion !== undefined) {
    html.dataset.reducedMotion = prefs.reducedMotion
  }
}

/**
 * Lit les préférences courantes depuis les datasets HTML.
 */
export function readAppearanceFromDOM(): Partial<AppearancePrefs> {
  if (typeof document === 'undefined') return {}
  const html = document.documentElement
  return {
    theme: (html.dataset.theme as AppearancePrefs['theme'] | undefined) ?? 'auto',
    textSize: html.dataset.textSize
      ? (Number(html.dataset.textSize) as AppearancePrefs['textSize'])
      : 16,
    density: (html.dataset.density as AppearancePrefs['density'] | undefined) ?? 'comfortable',
    reducedMotion:
      (html.dataset.reducedMotion as AppearancePrefs['reducedMotion'] | undefined) ?? 'auto',
  }
}
