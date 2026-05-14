const PHONE_FR_REGEX = /^(?:\+33|0)[1-9](?:[ .\-]?\d{2}){4}$/

/**
 * Normalise un numéro de téléphone français en format E.164.
 */
export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('33') && digits.length === 11) {
    return `+${digits}`
  }
  if (digits.startsWith('0') && digits.length === 10) {
    return `+33${digits.slice(1)}`
  }
  if (digits.startsWith('+33') && digits.length === 12) {
    return digits
  }
  // Fallback : si ça ressemble déjà à un E.164
  if (digits.startsWith('+')) {
    return digits
  }
  return phone
}

/**
 * Formate un numéro E.164 en affichage français (06 08 93 81 07).
 */
export function formatPhoneDisplay(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, '')
  const fr = digits.startsWith('33') ? `0${digits.slice(2)}` : digits
  if (fr.length !== 10) return phoneE164
  return `${fr.slice(0, 2)} ${fr.slice(2, 4)} ${fr.slice(4, 6)} ${fr.slice(6, 8)} ${fr.slice(8, 10)}`
}

/**
 * Retourne true si le numéro est un téléphone français valide.
 */
export function isValidFrenchPhone(phone: string): boolean {
  return PHONE_FR_REGEX.test(phone)
}
