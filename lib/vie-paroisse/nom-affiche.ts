/**
 * Calcule le nom à afficher selon le consentement de publication RGPD.
 * - Consentement accordé : nom complet
 * - Consentement refusé : prénom + initiale du dernier mot ("Marie Dupont" → "Marie D.")
 *
 * Ne jamais stocker la valeur retournée en DB — donnée dérivée uniquement.
 */
export function getNomAffiche(nomComplet: string, consentementPublication: boolean): string {
  if (consentementPublication) return nomComplet
  const parts = nomComplet.trim().split(/\s+/)
  if (parts.length <= 1) return nomComplet.trim()
  const [prenom, ...rest] = parts
  const dernier = rest.at(-1) ?? prenom ?? ''
  const initiale = dernier[0]?.toUpperCase() ?? ''
  return `${prenom ?? ''} ${initiale}.`
}
