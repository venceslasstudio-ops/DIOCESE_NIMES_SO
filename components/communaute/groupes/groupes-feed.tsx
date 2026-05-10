import { getGroupesFeed } from '../../../lib/groupes/get-groupes'
import { GroupeCard } from './groupe-card'
import { EmptyGroupes } from './empty-groupes'

interface Props {
  paroisse?: string
  categorie?: string
}

export default async function GroupesFeed({ paroisse, categorie }: Props) {
  const { docs, count } = await getGroupesFeed({
    paroisse,
    categorie: categorie as Parameters<typeof getGroupesFeed>[0]['categorie'],
  })

  if (count === 0) {
    return <EmptyGroupes paroisse={paroisse} />
  }

  return (
    <section aria-label="Annuaire des groupes">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {docs.map((groupe, i) => (
          <GroupeCard
            key={groupe.id}
            groupe={groupe}
            priority={i < 3}
            showParoisse={!paroisse || paroisse === 'toutes'}
          />
        ))}
      </div>
    </section>
  )
}
