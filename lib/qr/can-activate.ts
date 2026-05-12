import { validateWindow } from './validate-window'

export interface QrCodeDoc {
  code: string
  validFrom: string
  validUntil: string
  maxUses: number
  usedCount: number
  revoked?: boolean | null
}

export type ActivationResult =
  | { ok: true }
  | { ok: false; status: 404 | 410 | 425 | 429; reason: string }

/**
 * Détermine si un QR code peut être activé.
 *
 * Vérifie : existence, révocation, fenêtre temporelle, maxUses.
 * Story 6.10 — AC-4 + AC-5.
 */
export function canActivate(qr: QrCodeDoc | null | undefined): ActivationResult {
  if (!qr) {
    return { ok: false, status: 404, reason: 'QR code introuvable.' }
  }

  if (qr.revoked) {
    return { ok: false, status: 410, reason: 'Ce QR code a été révoqué.' }
  }

  const windowStatus = validateWindow(qr.validFrom, qr.validUntil)
  if (windowStatus === 'too-early') {
    return { ok: false, status: 425, reason: "Ce QR code n'est pas encore actif." }
  }
  if (windowStatus === 'expired') {
    return { ok: false, status: 410, reason: "Ce QR code n'est plus valide." }
  }

  if (qr.usedCount >= qr.maxUses) {
    return { ok: false, status: 429, reason: 'Ce QR code a atteint son nombre maximum de scans.' }
  }

  return { ok: true }
}
