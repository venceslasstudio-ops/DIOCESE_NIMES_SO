import { parseHomeliesParams } from '../../../lib/feed/params-homelies'
import { getHomeliesFeed } from '../../../lib/feed/homelies'
import { HomelieFeatured, HomelieRow } from './homelie-card'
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

  const showParoisse = !params.paroisse || params.paroisse === 'toutes'
  const [featured, ...rest] = docs

  return (
    <section
      aria-label="Liste des homélies"
      style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
    >
      {/* À la une — la dernière homélie ressort ; les archives suivent en liste
          compacte (table des matières), pour casser le card-slop (A2). */}
      {featured ? <HomelieFeatured homelie={featured} showParoisse={showParoisse} /> : null}

      {rest.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rest.map((homelie) => (
            <HomelieRow key={homelie.id} homelie={homelie} showParoisse={showParoisse} />
          ))}
        </div>
      ) : null}

      {hasMore && nextCursor ? (
        <LoadMoreButton cursor={nextCursor} paroisse={params.paroisse} pretre={params.pretre} />
      ) : null}
    </section>
  )
}
