import { getPayload } from 'payload'
import configPromise from '../payload.config'

async function seedEvenements() {
  const payload = await getPayload({ config: configPromise })
  console.log('Seeding Evenements de démo pour NDE...')

  // Get NDE paroisse id
  const nde = await payload.find({
    collection: 'paroisses',
    where: { slug: { equals: 'notre-dame-des-enfants' } },
    limit: 1,
  })

  const ndeId = nde.docs[0]?.id
  if (!ndeId) {
    console.error('Paroisse Notre-Dame des Enfants introuvable. Avez-vous seed les paroisses ?')
    process.exit(1)
  }

  // Define 5 demo events
  const evenementsData = [
    {
      titre: 'Messe du dimanche',
      dateDebut: '2026-06-07T10:30:00.000Z',
      dateFin: '2026-06-07T11:30:00.000Z',
      categorie: 'messe' as const,
      rrule: 'FREQ=WEEKLY;BYDAY=SU',
      paroisses: [ndeId],
      statut: 'published' as const,
      lieu: 'Église NDE',
    },
    {
      titre: 'Adoration - 1er vendredi',
      dateDebut: '2026-06-05T18:00:00.000Z',
      dateFin: '2026-06-05T19:00:00.000Z',
      categorie: 'adoration' as const,
      categorieSpeciale: 'premier-vendredi-nde' as const,
      rrule: 'FREQ=MONTHLY;BYDAY=1FR',
      paroisses: [ndeId],
      statut: 'published' as const,
      lieu: 'Église NDE',
    },
    {
      titre: 'Kermesse Paroissiale 2026',
      dateDebut: '2026-06-14T09:00:00.000Z',
      dateFin: '2026-06-14T18:00:00.000Z',
      categorie: 'kermesse' as const,
      paroisses: [ndeId],
      statut: 'published' as const,
      lieu: "Parvis de l'église",
    },
    {
      titre: 'Réunion du conseil pastoral',
      dateDebut: '2026-06-10T20:00:00.000Z',
      dateFin: '2026-06-10T22:00:00.000Z',
      categorie: 'reunion' as const,
      paroisses: [ndeId],
      statut: 'published' as const,
      lieu: 'Salle paroissiale NDE',
    },
    {
      titre: 'Concert chorale annulé',
      dateDebut: '2026-06-20T20:00:00.000Z',
      categorie: 'concert' as const,
      paroisses: [ndeId],
      statut: 'annule' as const,
      lieu: 'Église NDE',
    },
  ]

  for (const data of evenementsData) {
    try {
      await payload.create({
        collection: 'evenements',
        data,
      })
      console.log(`Created event: ${data.titre}`)
    } catch (error) {
      console.error(`Failed to create event ${data.titre}:`, error)
    }
  }

  console.log('Seeding completed.')
  process.exit(0)
}

seedEvenements().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
