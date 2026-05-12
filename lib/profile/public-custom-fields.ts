/**
 * Liste blanche des champs custom affichables sur le profil public.
 * Tout champ absent de cette liste est masqué par défaut (anti-fuite RGPD).
 */
export const PUBLIC_CUSTOM_FIELDS = [
  'competences',
  'disponibilites',
  'instagram',
  'mission_eap',
  'fonction_eap',
  'site_personnel',
] as const

export type PublicCustomFieldKey = (typeof PUBLIC_CUSTOM_FIELDS)[number]

/**
 * Filtre un objet champsCustom pour ne garder que la whitelist publique.
 */
export function filterPublicCustom(
  champsCustom: Record<string, string> | null | undefined,
): Record<string, string> {
  if (!champsCustom || typeof champsCustom !== 'object') return {}
  return Object.fromEntries(
    Object.entries(champsCustom).filter(([k]) =>
      (PUBLIC_CUSTOM_FIELDS as readonly string[]).includes(k),
    ),
  )
}
