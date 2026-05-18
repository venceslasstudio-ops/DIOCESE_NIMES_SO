import { redirect } from 'next/navigation'
import { getCurrentUser } from '../../../../../lib/auth/getCurrentUser'
import PublierPetiteAnnonceForm from './form'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Publier une annonce — Petites Annonces',
  description: 'Publiez une petite annonce entre paroissiens de Nîmes Sud-Ouest.',
}

export default async function PublierPetiteAnnoncePage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect('/connexion?next=/communaute/annonces/publier')
  }

  const authorizedRoles = [
    'utilisateur-verifie',
    'contributeur',
    'moderateur',
    'pretre',
    'super-admin',
  ]
  const userRole = typeof user.role === 'string' ? user.role : ''
  if (!authorizedRoles.includes(userRole)) {
    redirect('/connexion?next=/communaute/annonces/publier')
  }

  // Déterminer la paroisse par défaut depuis le profil utilisateur
  const userParoisseSlug =
    user.paroisse && typeof user.paroisse === 'object' && 'slug' in user.paroisse
      ? (user.paroisse as { slug?: string }).slug
      : undefined

  return (
    <>
      <h1 className="sr-only">Publier une annonce</h1>
      <PublierPetiteAnnonceForm defaultParoisse={userParoisseSlug} />
    </>
  )
}
