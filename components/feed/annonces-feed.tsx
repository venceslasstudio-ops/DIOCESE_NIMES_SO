import { parseFeedParams } from '../../lib/feed/params'
import { getAnnoncesFeed } from '../../lib/feed/annonces'
import { AnnonceCard } from './annonce-card'
import { LoadMoreButton } from './load-more-button'
import { EmptyFeed } from './empty-feed'

interface Props {
  searchParams: Record<string, string | string[] | undefined>
}

export default async function AnnoncesFeed({ searchParams }: Props) {
  const params = parseFeedParams(searchParams)
  const { docs, nextCursor, hasMore } = await getAnnoncesFeed(params)

  if (docs.length === 0) {
    return <EmptyFeed paroisse={params.paroisse} />
  }

  return (
    <section aria-label="Fil d'annonces">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((annonce, i) => (
          <AnnonceCard
            key={annonce.id}
            annonce={annonce}
            priority={i < 3}
            showParoisse={!params.paroisse || params.paroisse === 'toutes'}
          />
        ))}
      </div>
      {hasMore && nextCursor ? (
        <LoadMoreButton
          cursor={nextCursor}
          paroisse={params.paroisse}
          categorie={params.categorie}
        />
      ) : null}
    </section>
  )
}
