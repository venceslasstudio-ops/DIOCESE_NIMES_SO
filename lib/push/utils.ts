/**
 * Helpers utilitaires pour la Web Push côté client et serveur.
 */

/**
 * Convertit une clé VAPID base64url en Uint8Array.
 * Requis pour `applicationServerKey` dans PushManager.subscribe().
 */
export function urlBase64ToUint8Array(base64url: string): Uint8Array {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4)
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const output = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) {
    output[i] = rawData.charCodeAt(i)
  }
  return output
}

/**
 * Hache un endpoint push avec SHA-256 et retourne les 12 premiers caractères hex.
 * Utilisé dans les logs (PII zero-leak) — jamais l'endpoint complet.
 */
export async function hashEndpoint(endpoint: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(endpoint)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 12)
}

/**
 * Extrait un préfixe safe d'un endpoint (40 premiers caractères).
 * Utilisé pour le debugging sans exposer l'identifiant device complet.
 */
export function endpointPrefix(endpoint: string): string {
  return endpoint.slice(0, 40)
}
