const patternCache = new Map<string, RegExp>()

/**
 * Normalise le texte :
 * - minuscules
 * - supprime les accents / diacritiques
 */
export function normalize(text: string): string {
  if (!text) return ''
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/**
 * Construit une Regex pour le mot :
 * - intègre le mot normalisé
 * - gère les variantes avec espaces / tabulations / ponctuations entre chaque lettre (ex: "s p a m", "s.p.a.m")
 * - applique un word boundary (\b) pour éviter les faux positifs
 */
export function buildPattern(word: string): RegExp {
  const normalized = normalize(word).trim()
  if (!normalized) throw new Error('Mot invalide ou vide')
  
  if (patternCache.has(normalized)) {
    return patternCache.get(normalized)!
  }

  // Pour éviter des ReDoS sur des mots trop longs ou bizarres
  if (normalized.length > 100) throw new Error('Mot trop long')

  // Variante avec espaces/ponctuations : "spam" → "s[\W_]*p[\W_]*a[\W_]*m"
  // Attention à échapper les caractères spéciaux regex existants dans le mot
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const spaced = escaped.split('').join('[\\W_]*')
  
  // Utilisation de \b pour le word boundary. Le drapeau 'u' est ajouté pour le support unicode
  const regex = new RegExp(`\\b${spaced}\\b`, 'iu')
  
  // Limiter la taille du cache pour éviter des fuites de mémoire (ex. 1000 mots max)
  if (patternCache.size >= 1000) {
    const firstKey = patternCache.keys().next().value
    if (firstKey) patternCache.delete(firstKey)
  }
  
  patternCache.set(normalized, regex)
  return regex
}

/**
 * Vérifie si le texte contient au moins un des mots interdits.
 * 
 * @param text Le texte à vérifier (max 5000 chars pour éviter ReDoS)
 * @param badwordsList La liste des mots interdits (chaines de caractères)
 * @returns { hasBadword: boolean, matches: string[] }
 * @throws Error si le texte dépasse 5000 caractères
 */
export function checkBadwords(text: string, badwordsList: string[]): { hasBadword: boolean, matches: string[] } {
  if (text.trim() === '' || !badwordsList || badwordsList.length === 0) {
    return { hasBadword: false, matches: [] }
  }

  // Refus au lieu de troncature silencieuse pour éviter les bypass par padding
  if (text.length > 5000) {
    throw new Error('Le texte à vérifier dépasse la limite autorisée de 5000 caractères.')
  }

  const normalizedText = normalize(text)
  const matches: string[] = []

  for (const word of badwordsList) {
    try {
      const pattern = buildPattern(word)
      if (pattern.test(normalizedText)) {
        matches.push(word)
      }
    } catch {
      // Si la construction du pattern échoue, on ignore
    }
  }

  return {
    hasBadword: matches.length > 0,
    matches,
  }
}
