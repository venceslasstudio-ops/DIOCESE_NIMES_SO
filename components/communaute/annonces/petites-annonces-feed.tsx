import { parsePetiteAnnonceFeedParams } from '../../../lib/feed/petites-annonces-params'
import { getPetitesAnnoncesFeed } from '../../../lib/feed/petites-annonces'
import { PetiteAnnonceCard } from './petite-annonce-card'
import { LoadMorePetitesAnnoncesButton } from './load-more-petites-annonces-button'
import { PetiteAnnonceEmpty } from './petite-annonce-empty'

interface Props {
  searchParams: Record<string, string | string[] | undefined>
}

export default async function PetitesAnnoncesFeed({ searchParams }: Props) {
  const params = parsePetiteAnnonceFeedParams(searchParams)
  const { docs, nextCursor, hasMore } = await getPetitesAnnoncesFeed(params)

  if (docs.length === 0) {
    return <PetiteAnnonceEmpty />
  }

  return (
    <section aria-label="Petites annonces">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((annonce, i) => (
          <PetiteAnnonceCard
            key={annonce.id}
            annonce={annonce}
            priority={i < 3}
            showParoisse={!params.paroisse || params.paroisse === 'toutes'}
          />
        ))}
      </div>
      {hasMore && nextCursor ? (
        <LoadMorePetitesAnnoncesButton
          cursor={nextCursor}
          paroisse={params.paroisse}
          categorie={params.categorie}
        />
      ) : null}
    </section>
  )
}
