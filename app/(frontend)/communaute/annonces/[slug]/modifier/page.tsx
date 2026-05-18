import { notFound, redirect } from 'next/navigation'
import { getPayload } from '../../../../../../lib/payload/getPayloadHMR'
import { getCurrentUser } from '../../../../../../lib/auth/getCurrentUser'
import ModifierPetiteAnnonceForm from './form'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Modifier mon annonce — Petites Annonces',
}

interface Props {
  params: Promise<{ slug: string }>
}

export default async function ModifierPetiteAnnoncePage({ params }: Props) {
  const { slug } = await params
  const user = await getCurrentUser()

  if (!user) {
    redirect('/connexion?next=/communaute/annonces/' + slug + '/modifier')
  }

  const payload = await getPayload()
  const result = await payload.find({
    collection: 'petites-annonces',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  const annonce = result.docs[0] as
    | {
        id: number | string
        auteur?: number | string | null
        titre: string
        description: string
        image?: string | null
        statut: string
      }
    | undefined

  if (!annonce) notFound()

  const auteurId = String(annonce.auteur)

  if (auteurId !== String(user.id)) {
    redirect('/communaute/annonces')
  }

  if (annonce.statut !== 'publiee' && annonce.statut !== 'en_attente') {
    redirect('/communaute/annonces')
  }

  return (
    <>
      <h1 className="sr-only">Modifier l&apos;annonce</h1>
      <ModifierPetiteAnnonceForm
        slug={slug}
        annonce={{
          id: annonce.id,
          titre: annonce.titre,
          description: annonce.description,
          image: annonce.image,
        }}
      />
    </>
  )
}
