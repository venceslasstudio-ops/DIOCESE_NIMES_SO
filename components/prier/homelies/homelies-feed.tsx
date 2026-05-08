import { parseHomeliesParams } from '../../../lib/feed/params-homelies'
import { getHomeliesFeed } from '../../../lib/feed/homelies'
import { HomelieCard } from './homelie-card'
import { LoadMoreButton } from './load-more-button'
import { EmptyFeed } from './empty-feed'

interface Props {
  searchParams: Record<string, string | string[] | undefined>
}

export default async function HomeliesFeed({ searchParams }: Props) {
  const params = parseHomeliesParams(searchParams)
  const { docs, nextCursor, hasMore } = await getHomeliesFeed(params)

  if (docs.length === 0) {
    return <EmptyFeed paroisse={params.paroisse} pretre={params.pretre} />
  }

  return (
    <section aria-label="Liste des homélies">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((homelie, i) => (
          <HomelieCard
            key={homelie.id}
            homelie={homelie}
            priority={i < 3}
            showParoisse={!params.paroisse || params.paroisse === 'toutes'}
          />
        ))}
      </div>
      {hasMore && nextCursor ? (
        <LoadMoreButton
          cursor={nextCursor}
          paroisse={params.paroisse}
          pretre={params.pretre}
        />
      ) : null}
    </section>
  )
}
