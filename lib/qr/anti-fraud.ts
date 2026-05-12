/**
 * Anti-fraud léger pour les activations QR.
 *
 * Story 6.10 — AC-5 :
 * - Pattern email suspect (chiffres random, domaine jetable).
 * - Détection de burst IP (/24 en < 10 min).
 */

const SUSPICIOUS_EMAIL_PATTERNS = [
  /\d{4,}/, // 4+ chiffres consécutifs
]

const DISPOSABLE_DOMAINS = new Set([
  'tempmail.com',
  'throwaway.com',
  'guerrillamail.com',
  'mailinator.com',
  'yopmail.com',
  'sharklasers.com',
  'getairmail.com',
  '10minutemail.com',
  'burnermail.io',
])

export interface FraudCheckResult {
  flagged: boolean
  reason?: string
}

/**
 * Vérifie si un email est suspect (pattern chiffres + domaine jetable).
 */
export function checkEmailFraud(email: string): FraudCheckResult {
  const lower = email.toLowerCase()
  const domain = lower.split('@')[1] ?? ''

  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { flagged: true, reason: `Domaine jetable détecté : ${domain}` }
  }

  const local = lower.split('@')[0] ?? ''
  if (SUSPICIOUS_EMAIL_PATTERNS.some((re) => re.test(local))) {
    return { flagged: true, reason: 'Pattern email suspect (chiffres aléatoires).' }
  }

  return { flagged: false }
}

/**
 * Anonymise une IP en /24 (masque le dernier octet).
 * Ex: "192.168.1.42" → "192.168.1.0"
 */
export function anonymizeIp(ip: string): string {
  const parts = ip.split('.')
  if (parts.length === 4) {
    parts[3] = '0'
    return parts.join('.')
  }
  // IPv6 : tronquer
  return ip.split(':').slice(0, 4).join(':') + '::'
}

/**
 * Vérifie si un burst d'activations depuis la même /24 est suspect.
 * > 50 % des usages d'un QR depuis la même /24 en < 10 min.
 */
export function checkIpBurst(
  usages: { ip?: string | null; usedAt: string }[],
  currentIp: string,
  thresholdRatio = 0.5,
  windowMinutes = 10,
): FraudCheckResult {
  const prefix = anonymizeIp(currentIp)
  const now = Date.now()
  const windowMs = windowMinutes * 60 * 1000

  const recentSamePrefix = usages.filter((u) => {
    if (!u.ip) return false
    const userPrefix = anonymizeIp(u.ip)
    const usedAt = new Date(u.usedAt).getTime()
    return userPrefix === prefix && now - usedAt < windowMs
  })

  const ratio = usages.length > 0 ? recentSamePrefix.length / usages.length : 0

  if (ratio > thresholdRatio && recentSamePrefix.length >= 3) {
    return {
      flagged: true,
      reason: `Burst IP suspect : ${recentSamePrefix.length.toString()} activations depuis ${prefix} en ${windowMinutes.toString()} min.`,
    }
  }

  return { flagged: false }
}
