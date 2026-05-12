import { normalizePrivacyPrefs } from '@/lib/privacy/privacy-schema'

export function getDisplayName(
  personData: { nom?: string | null; prenom?: string | null },
  viewerContext: { isSelf?: boolean; isModerator?: boolean } = {},
  privacyPrefsRaw?: unknown,
): string {
  const prefs = normalizePrivacyPrefs(privacyPrefsRaw)

  if (
    prefs.vieParoisseDisplay === 'invisible' &&
    !viewerContext.isSelf &&
    !viewerContext.isModerator
  ) {
    return ''
  }

  const nom = (personData.nom ?? '').trim()
  const prenom = (personData.prenom ?? '').trim()

  if (prefs.vieParoisseDisplay === 'full' || viewerContext.isSelf || viewerContext.isModerator) {
    if (prenom && nom) return `${prenom} ${nom}`
    return prenom || nom || ''
  }

  // initial
  const initialPrenom = prenom.charAt(0).toUpperCase()
  const initialNom = nom.charAt(0).toUpperCase()
  if (initialPrenom && initialNom) return `${initialPrenom}. ${initialNom}.`
  if (initialPrenom) return `${initialPrenom}.`
  if (initialNom) return `${initialNom}.`
  return ''
}
