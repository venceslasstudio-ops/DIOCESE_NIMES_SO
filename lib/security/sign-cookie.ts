import { createHmac, timingSafeEqual } from 'crypto'

import { getEnv } from '@/lib/env'

function getSecret(): string {
  return getEnv().COOKIE_SIGNING_SECRET
}

/**
 * Signe une valeur en ajoutant un HMAC SHA-256 tronqué à 16 caractères.
 * Format retourné : "{valeur}.{signature}"
 */
export function signCookieValue(value: string): string {
  const sig = createHmac('sha256', getSecret()).update(value).digest('base64url').slice(0, 16)
  return `${value}.${sig}`
}

/**
 * Vérifie la signature d'une valeur de cookie signée.
 * Retourne la valeur originale si valide, null sinon.
 * Utilise timingSafeEqual pour éviter les timing attacks.
 */
export function verifyCookieValue(signed: string): string | null {
  const dotIndex = signed.lastIndexOf('.')
  if (dotIndex === -1) return null
  const value = signed.slice(0, dotIndex)
  const sig = signed.slice(dotIndex + 1)
  if (!value || !sig) return null

  const expected = createHmac('sha256', getSecret()).update(value).digest('base64url').slice(0, 16)

  if (sig.length !== expected.length) return null

  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected)) ? value : null
  } catch {
    return null
  }
}
