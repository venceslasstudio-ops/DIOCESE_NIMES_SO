export type WindowStatus = 'valid' | 'too-early' | 'expired'

/**
 * Vérifie si la date courante est dans la fenêtre [validFrom, validUntil].
 *
 * @returns 'valid' | 'too-early' | 'expired'
 */
export function validateWindow(validFrom: Date | string, validUntil: Date | string): WindowStatus {
  const now = Date.now()
  const from = new Date(validFrom).getTime()
  const until = new Date(validUntil).getTime()

  if (now < from) return 'too-early'
  if (now > until) return 'expired'
  return 'valid'
}
