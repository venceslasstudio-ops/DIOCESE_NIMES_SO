import 'server-only'
import { unstable_cache } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import { getAnnoncesForRole, getAnnoncesCounts, type AnnonceListItem } from './get-annonces'
import { getIntentionsCount } from './get-intentions'
import { getModerationCounts } from './get-moderation'

export type PretreDashboard = {
  counts: {
    draftsAvalider: number
    signalements: number
    intentions: number
    inscriptions: number
  }
  myActivity: AnnonceListItem[]
  teamActivity: AnnonceListItem[]
}

export async function getPretreDashboard(opts: {
  userId: number | null
}): Promise<PretreDashboard> {
  return unstable_cache(
    async () => {
      const [annoncesCounts, intentionsCount, modCounts, allRecent] = await Promise.all([
        getAnnoncesCounts({ role: 'pretre' }),
        getIntentionsCount(),
        getModerationCounts(),
        getAnnoncesForRole({ role: 'pretre', limit: 30 }),
      ])

      // Inscriptions = nb d'inscriptions à valider — fallback 0 (table optionnelle)
      let inscriptions = 0
      try {
        const supabase = await createServerClient()
        const { count } = await supabase
          .from('inscriptions')
          .select('id', { count: 'exact', head: true })
          .eq('statut', 'pending')
        inscriptions = count ?? 0
      } catch {
        inscriptions = 0
      }

      const myActivity = opts.userId
        ? allRecent.filter((a) => a.auteurId === opts.userId).slice(0, 5)
        : []
      const teamActivity = opts.userId
        ? allRecent.filter((a) => a.auteurId !== opts.userId && a.statut !== 'archived').slice(0, 5)
        : allRecent.slice(0, 5)

      return {
        counts: {
          draftsAvalider: annoncesCounts.pending,
          signalements: modCounts.enAttente,
          intentions: intentionsCount.pending,
          inscriptions,
        },
        myActivity,
        teamActivity,
      }
    },
    ['contrib-dashboard-pretre', String(opts.userId ?? 'none')],
    {
      revalidate: 30,
      tags: ['dashboard', 'pretre', 'annonces', 'moderation', 'intentions'],
    },
  )()
}
