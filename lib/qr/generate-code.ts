/**
 * Génère un code QR aléatoire sécurisé (192 bits d'entropie).
 *
 * 24 bytes random → base64url → ~32 caractères.
 * Story 6.10 — AC-7 entropie 192 bits.
 */
export function generateQrCode(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Buffer.from(bytes).toString('base64url')
}
