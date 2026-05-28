import 'server-only'
import { unstable_cache } from 'next/cache'
import {
  getSignalements,
  getModerationCounts,
  getVerificationsPendingCount,
} from './get-moderation'
import type { SignalementItem } from './get-moderation'

export type ModerateurDashboard = {
  counts: {
    signalementsUrgents: number
    commentairesSignales: number
    comptesVerification: number
    suspendusActifs: number
  }
  recentSignalements: SignalementItem[]
  totalQueue: number
}

export async function getModerateurDashboard(): Promise<ModerateurDashboard> {
  return unstable_cache(
    async () => {
      const [modCounts, recent, verifPending] = await Promise.all([
        getModerationCounts(),
        getSignalements({ statut: 'en_attente', limit: 5 }),
        getVerificationsPendingCount(),
      ])
      const commentaires = recent.filter((s) => s.type === 'commentaire').length
      return {
        counts: {
          signalementsUrgents: modCounts.urgents,
          commentairesSignales: commentaires,
          comptesVerification: verifPending,
          suspendusActifs: 0, // approximé via getSuspendedUsers côté page si besoin
        },
        recentSignalements: recent,
        totalQueue: modCounts.enAttente + modCounts.enTraitement,
      }
    },
    ['contrib-dashboard-moderateur'],
    { revalidate: 30, tags: ['dashboard', 'moderateur', 'moderation', 'utilisateurs'] },
  )()
}
