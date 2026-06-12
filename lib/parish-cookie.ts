/**
 * Nom du cookie de paroisse sélectionnée — module sans 'use client' pour être
 * importable depuis les Server Components (layout, page accueil).
 *
 * Importer cette constante depuis lib/parish-context.tsx (module client)
 * dans un RSC ne fonctionne PAS : l'export devient une référence client et
 * `cookieStore.get(...)` reçoit autre chose que la string. Source unique ici.
 */
export const PARISH_COOKIE_KEY = 'selected_paroisse'
export const PARISH_STORAGE_KEY = 'selected_paroisse'
