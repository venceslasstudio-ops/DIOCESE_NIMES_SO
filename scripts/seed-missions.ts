import 'tsx'
import { getPayload } from '@/lib/payload/getPayloadHMR'

async function seed() {
  const payload = await getPayload()

  // Récupérer la première paroisse pour l'association
  const { docs: paroisses } = await payload.find({
    collection: 'paroisses',
    limit: 1,
    overrideAccess: true,
  })

  if (paroisses.length === 0) {
    console.error('Aucune paroisse trouvée. Seed paroisses dabord.')
    process.exit(1)
  }

  const paroisseId = paroisses[0]?.id
  if (!paroisseId) {
    console.error('Aucune paroisse trouvée. Seed paroisses dabord.')
    process.exit(1)
  }

  const missions = [
    {
      titre: "Nettoyage de l'église — Urgent",
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [
                {
                  type: 'text',
                  text: "Nous avons besoin de volontaires pour nettoyer l'église avant les fêtes de Pâques.",
                },
              ],
            },
          ],
        },
      },
      paroisse: paroisseId,
      categoriemission: 'nettoyage',
      urgence: 'urgente',
      dateDebut: new Date().toISOString(),
      nbVolontairesMin: 3,
      nbVolontairesMax: 8,
      statut: 'ouverte',
      competences: [{ competence: 'Disponible weekend' }],
      contactNom: 'Marie Dupont',
    },
    {
      titre: 'Accueil des nouveaux paroissiens',
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [
                {
                  type: 'text',
                  text: 'Accueillir les nouveaux visiteurs après la messe dominicale.',
                },
              ],
            },
          ],
        },
      },
      paroisse: paroisseId,
      categoriemission: 'accueil',
      urgence: 'normale',
      nbVolontairesMin: 2,
      statut: 'ouverte',
      competences: [{ competence: 'Permis B' }],
      contactNom: 'Jean Martin',
    },
    {
      titre: 'Jardinage du parc',
      description: {
        root: {
          type: 'root',
          children: [
            {
              type: 'paragraph',
              children: [{ type: 'text', text: 'Entretien du jardin paroissial.' }],
            },
          ],
        },
      },
      paroisse: paroisseId,
      categoriemission: 'jardinage',
      urgence: 'normale',
      nbVolontairesMin: 2,
      nbVolontairesMax: 4,
      statut: 'pourvue',
      volontaires: [],
      contactNom: 'Pierre Lefebvre',
    },
  ]

  for (const mission of missions) {
    try {
      await payload.create({
        collection: 'missions',

        data: mission as any,
        overrideAccess: true,
      })
      console.log(`Mission créée : ${mission.titre}`)
    } catch (err) {
      console.error(`Erreur création mission "${mission.titre}":`, err)
    }
  }

  console.log('Seed missions terminé.')
}

seed().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
