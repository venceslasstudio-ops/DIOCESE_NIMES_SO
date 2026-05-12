import type { BasePayload } from 'payload'

export interface CanRequestResult {
  allowed: boolean
  reason?:
    | 'already-verified'
    | 'pending-request'
    | 'cooldown-48h'
    | 'cooldown-14d'
    | 'blocked-5-refus'
  cooldownHoursRemaining?: number
}

const MS_PER_HOUR = 60 * 60 * 1000
const MS_PER_DAY = 24 * MS_PER_HOUR
const COOLDOWN_48H_MS = 48 * MS_PER_HOUR
const COOLDOWN_14D_MS = 14 * MS_PER_DAY

/**
 * Vérifie si un utilisateur peut créer une nouvelle demande de vérification.
 * Implémente les règles de cooldown (AC-7).
 *
 * @param userId — ID Payload de l'utilisateur
 * @param payload — instance Payload
 * @returns {CanRequestResult}
 */
export async function canRequestVerification(
  userId: number,
  payload: BasePayload,
): Promise<CanRequestResult> {
  // 1. Vérifier si l'utilisateur est déjà vérifié
  const { docs: users } = await payload.find({
    collection: 'utilisateurs',
    where: { id: { equals: userId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const user = users[0]
  if (user && (user as { verifie?: boolean }).verifie === true) {
    return { allowed: false, reason: 'already-verified' }
  }

  // 2. Vérifier s'il y a une demande en cours
  const { docs: pending } = await payload.find({
    collection: 'verification-requests',
    where: {
      and: [{ user: { equals: userId } }, { status: { in: ['en_attente', 'en_traitement'] } }],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (pending.length > 0) {
    return { allowed: false, reason: 'pending-request' }
  }

  // 3. Récupérer l'historique des demandes refusées/retirées
  const { docs: history } = await payload.find({
    collection: 'verification-requests',
    where: {
      and: [{ user: { equals: userId } }, { status: { in: ['refuse', 'retire'] } }],
    },
    sort: '-createdAt',
    limit: 10,
    depth: 0,
    overrideAccess: true,
  })

  const refusedCount = history.filter((r) => (r as { status?: string }).status === 'refuse').length

  // 4. Blocage permanent après 5 refus cumulés
  if (refusedCount >= 5) {
    return { allowed: false, reason: 'blocked-5-refus' }
  }

  // 5. Cooldown 14 jours après 2 refus consécutifs
  const consecutiveRefus = (() => {
    let count = 0
    for (const r of history) {
      if ((r as { status?: string }).status === 'refuse') {
        count++
      } else {
        break
      }
    }
    return count
  })()

  if (consecutiveRefus >= 2) {
    const lastRefus = history.find((r) => (r as { status?: string }).status === 'refuse')
    if (lastRefus) {
      const decidedAt = (lastRefus as { decidedAt?: string }).decidedAt
      const refDate = decidedAt
        ? new Date(decidedAt)
        : new Date((lastRefus as { createdAt?: string }).createdAt ?? '')
      const elapsed = Date.now() - refDate.getTime()
      if (elapsed < COOLDOWN_14D_MS) {
        return {
          allowed: false,
          reason: 'cooldown-14d',
          cooldownHoursRemaining: Math.ceil((COOLDOWN_14D_MS - elapsed) / MS_PER_HOUR),
        }
      }
    }
  }

  // 6. Cooldown 48h après un refus
  if (refusedCount >= 1) {
    const lastRefus = history.find((r) => (r as { status?: string }).status === 'refuse')
    if (lastRefus) {
      const decidedAt = (lastRefus as { decidedAt?: string }).decidedAt
      const refDate = decidedAt
        ? new Date(decidedAt)
        : new Date((lastRefus as { createdAt?: string }).createdAt ?? '')
      const elapsed = Date.now() - refDate.getTime()
      if (elapsed < COOLDOWN_48H_MS) {
        return {
          allowed: false,
          reason: 'cooldown-48h',
          cooldownHoursRemaining: Math.ceil((COOLDOWN_48H_MS - elapsed) / MS_PER_HOUR),
        }
      }
    }
  }

  return { allowed: true }
}
