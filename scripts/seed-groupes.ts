import { getPayload } from 'payload'
import configPromise from '../payload.config'

async function seedGroupes() {
  const payload = await getPayload({ config: configPromise })
  console.log('Seeding Groupes de démo...')

  // Lookup parish IDs by slug
  const parishesSlugs = ['notre-dame-des-enfants', 'saint-pierre', 'bethleem']
  const parishIds: Record<string, string | number> = {}

  for (const slug of parishesSlugs) {
    const result = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (result.docs[0]) {
      parishIds[slug] = result.docs[0].id
    } else {
      console.warn(`Paroisse "${slug}" introuvable — skip groupe lié.`)
    }
  }

  const ndeId = parishIds['notre-dame-des-enfants']
  const saintPierreId = parishIds['saint-pierre']
  const bethleemId = parishIds.bethleem

  const groupesData = [
    {
      nom: 'Chorale Notre-Dame des Enfants',
      paroisse: ndeId,
      categorieGroupe: 'chorale' as const,
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [
                {
                  type: 'text',
                  text: 'La chorale de Notre-Dame des Enfants anime les messes dominicales et les célébrations liturgiques. Répétitions tous les mercredis soir.',
                },
              ],
            },
          ],
        },
      },
      responsable: {
        nom: 'Marie Dupont',
        email: 'chorale.nde@example.com',
        telephone: '+33612345678',
      },
      actif: true,
      ordrePriorite: 1,
      statut: 'published' as const,
    },
    {
      nom: 'Scouts Saint-Pierre',
      paroisse: saintPierreId,
      categorieGroupe: 'scouts' as const,
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [
                {
                  type: 'text',
                  text: "Groupe scout Saint-Pierre — section louveteaux et éclaireurs. Rendez-vous hebdomadaire le samedi après-midi. Camps d'été en juillet.",
                },
              ],
            },
          ],
        },
      },
      responsable: {
        nom: 'Pierre Martin',
        email: 'scouts.saintpierre@example.com',
        telephone: '+33687654321',
      },
      actif: true,
      ordrePriorite: 2,
      statut: 'published' as const,
    },
    {
      nom: 'Catéchèse Bethléem',
      paroisse: bethleemId,
      categorieGroupe: 'catechese' as const,
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [
                {
                  type: 'text',
                  text: "Catéchisme pour les enfants du CE1 au CM2. Tous les mercredis après l'école de 14h à 15h30 en salle paroissiale.",
                },
              ],
            },
          ],
        },
      },
      responsable: {
        nom: 'Sophie Bernard',
        email: 'catechese.bethleem@example.com',
        telephone: '+33611223344',
      },
      actif: true,
      ordrePriorite: 3,
      statut: 'published' as const,
    },
  ]

  for (const data of groupesData) {
    if (!data.paroisse) {
      console.warn(`Skip "${data.nom}" — paroisse introuvable.`)
      continue
    }
    try {
      await payload.create({
        collection: 'groupes',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-assignment
        data: data as any,
      })
      console.log(`Created groupe: ${data.nom}`)
    } catch (error) {
      console.error(`Failed to create groupe ${data.nom}:`, error)
    }
  }

  console.log('Seeding groupes completed.')
  process.exit(0)
}

seedGroupes().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
