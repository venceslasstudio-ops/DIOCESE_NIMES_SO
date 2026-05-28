import 'server-only'
import { unstable_cache } from 'next/cache'
import { getAnnoncesForRole, getAnnoncesCounts, type AnnonceListItem } from './get-annonces'

export type ContribDashboard = {
  counts: { brouillons: number; enAttente: number; publiees: number }
  myDrafts: AnnonceListItem[]
  myPublished: AnnonceListItem[]
}

export async function getContribDashboard(opts: {
  userId: number | null
  paroisseIds?: number[]
}): Promise<ContribDashboard> {
  return unstable_cache(
    async () => {
      const [counts, drafts, published] = await Promise.all([
        getAnnoncesCounts({ role: 'contributeur', paroisseIds: opts.paroisseIds }),
        getAnnoncesForRole({
          role: 'contributeur',
          paroisseIds: opts.paroisseIds,
          statut: 'draft',
          auteurId: opts.userId,
          limit: 10,
        }),
        getAnnoncesForRole({
          role: 'contributeur',
          paroisseIds: opts.paroisseIds,
          statut: 'published',
          auteurId: opts.userId,
          limit: 10,
        }),
      ])
      return {
        counts: {
          brouillons: counts.draft,
          enAttente: counts.pending,
          publiees: published.length,
        },
        myDrafts: drafts,
        myPublished: published,
      }
    },
    [
      'contrib-dashboard-contrib',
      String(opts.userId ?? 'none'),
      String(opts.paroisseIds?.sort().join(',') ?? ''),
    ],
    { revalidate: 30, tags: ['dashboard', 'contributeur', 'annonces'] },
  )()
}
