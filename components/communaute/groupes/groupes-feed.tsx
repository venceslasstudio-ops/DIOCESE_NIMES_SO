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
      <div
        style={{
          padding: '16px 16px 24px',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
        }}
      >
        {docs.map((groupe, i) => (
          <GroupeCard
            key={groupe.id}
            groupe={groupe}
            priority={i < 4}
            showParoisse={!paroisse || paroisse === 'toutes'}
          />
        ))}
      </div>
    </section>
  )
}
