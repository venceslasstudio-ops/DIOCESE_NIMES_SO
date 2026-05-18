import { getPayload } from 'payload'
import configPromise from '../payload.config'

function paragraph(text: string) {
  return {
    type: 'paragraph',
    version: 1,
    children: [{ type: 'text', text, version: 1, format: 0, mode: 'normal', style: '', detail: 0 }],
    direction: null,
    format: '',
    indent: 0,
  }
}

function lexicalRoot(...texts: string[]) {
  return {
    root: {
      type: 'root',
      children: texts.map(paragraph),
      direction: null,
      format: '',
      indent: 0,
      version: 1,
    },
  }
}

async function seedAnnonces() {
  const payload = await getPayload({ config: configPromise })
  console.log('Seeding Annonces de démo…')

  const parishSlugs = ['notre-dame-des-enfants', 'saint-pierre', 'bethleem', 'caissargues']
  const parishIds: Record<string, string | number> = {}
  for (const slug of parishSlugs) {
    const result = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (result.docs[0]) parishIds[slug] = result.docs[0].id
  }

  // assignAuteur hook exige req.user — on prend le 1er super-admin trouvé.
  const admin = await payload.find({
    collection: 'utilisateurs',
    where: { role: { equals: 'super-admin' } },
    limit: 1,
    overrideAccess: true,
  })
  const adminUser = admin.docs[0]
  if (!adminUser) {
    throw new Error("Aucun super-admin trouvé en DB — exécute `pnpm seed` d'abord.")
  }

  const annoncesData = [
    {
      titre: 'Reprise des activités paroissiales',
      paroisse: parishIds['notre-dame-des-enfants'],
      categorie: 'annonce' as const,
      contenu: lexicalRoot(
        'La rentrée paroissiale aura lieu dimanche 8 septembre après la messe de 10h. Tous les groupes seront représentés : catéchisme, chorale, scouts, équipe liturgique. Venez nombreux découvrir les activités proposées cette année.',
        "Un verre de l'amitié sera offert dans le jardin de la cure.",
      ),
      statut: 'published' as const,
    },
    {
      titre: 'Concert de Noël à Bethléem',
      paroisse: parishIds.bethleem,
      categorie: 'evenement' as const,
      contenu: lexicalRoot(
        'La chorale de la paroisse Bethléem vous invite à son concert de Noël le 21 décembre à 20h30. Au programme : œuvres classiques et chants traditionnels.',
        'Entrée libre — participation libre au profit du Secours Catholique.',
      ),
      statut: 'published' as const,
    },
    {
      titre: 'Recherche bénévoles pour la maraude',
      paroisse: parishIds['saint-pierre'],
      categorie: 'besoin' as const,
      contenu: lexicalRoot(
        "L'équipe Saint-Vincent-de-Paul recherche des bénévoles pour les maraudes du mardi soir auprès des personnes sans abri du centre-ville de Nîmes.",
        'Engagement souple, équipe bienveillante. Contact via la sacristie.',
      ),
      statut: 'published' as const,
    },
    {
      titre: 'Caissargues — prière des mères',
      paroisse: parishIds.caissargues,
      categorie: 'annonce' as const,
      contenu: lexicalRoot(
        'Un nouveau groupe « Prière des mères » se réunira tous les premiers mardis du mois à 14h dans la sacristie de Caissargues.',
        'Ouvert à toutes les mamans, grands-mères et marraines.',
      ),
      statut: 'published' as const,
    },
  ]

  for (const data of annoncesData) {
    if (!data.paroisse) {
      console.warn(`Skip "${data.titre}" — paroisse introuvable.`)
      continue
    }
    const existing = await payload.find({
      collection: 'annonces',
      where: { titre: { equals: data.titre } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      console.log(`Skip "${data.titre}" — déjà présent.`)
      continue
    }
    try {
      await payload.create({
        collection: 'annonces',

        data: data as any,
        overrideAccess: true,

        user: adminUser as any,
      })
      console.log(`Created annonce: ${data.titre}`)
    } catch (error) {
      console.error(`Failed to create annonce ${data.titre}:`, error)
    }
  }

  console.log('Seeding annonces completed.')
  process.exit(0)
}

seedAnnonces().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
