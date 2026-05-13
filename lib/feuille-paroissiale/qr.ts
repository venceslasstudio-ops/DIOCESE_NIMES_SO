import * as QRCode from 'qrcode'

import { logger } from '@/lib/logger'

/**
 * Génère un data URL PNG d'un QR code haute densité pour la feuille paroissiale.
 *
 * Cible d'impression : 18×18 mm à ~300 dpi → 213 px. On rend en 256 px (marge
 * de sécurité) avec correction d'erreurs H pour rester scannable plié.
 *
 * Renvoie `null` (au lieu de throw) si la génération échoue, pour que le PDF
 * reste générable et tombe en mode "URL textuelle seule" gracieux.
 */
export async function generateFeuilleQrDataUrl(url: string): Promise<string | null> {
  try {
    return await QRCode.toDataURL(url, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      width: 256,
      margin: 1,
      color: { dark: '#0a0a0a', light: '#ffffff' },
    })
  } catch (err) {
    logger.warn({ err, url }, 'feuille.qr.generate.failed')
    return null
  }
}
