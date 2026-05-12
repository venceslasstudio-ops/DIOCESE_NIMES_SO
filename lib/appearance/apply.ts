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
    html.dataset.theme = prefs.theme
    if (prefs.theme === 'dark') {
      html.classList.add('dark')
    } else if (prefs.theme === 'light') {
      html.classList.remove('dark')
    } else {
      // 'auto' — laisser le script inline gérer
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      html.classList.toggle('dark', prefersDark)
    }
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
