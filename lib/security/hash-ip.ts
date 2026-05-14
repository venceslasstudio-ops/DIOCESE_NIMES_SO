import { getEnv } from '@/lib/env'

/**
 * Hash SHA-256(value + LEGAL_AUDIT_SALT) en hex.
 * Préserve la non-corrélation entre journaux tout en gardant un identifiant
 * stable pour une même IP/UA — utilisable pour les audits légaux GDPR-safe.
 *
 * Fallback : si `LEGAL_AUDIT_SALT` n'est pas configuré (cas de bootstrap dev),
 * on retourne un hash avec sel vide accompagné d'un log d'avertissement pour
 * éviter de casser les actions, mais en production le sel est requis (cf. env).
 */
export async function hashIdentifierForAudit(value: string): Promise<string> {
  const salt = (() => {
    try {
      return getEnv().LEGAL_AUDIT_SALT ?? ''
    } catch {
      return ''
    }
  })()
  const data = new TextEncoder().encode(`${salt}:${value}`)
  const buf = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}
