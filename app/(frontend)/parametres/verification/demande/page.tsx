import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { SettingsShell } from '@/components/parametres/settings-shell'
import { RequestForm } from './request-form'

export const metadata = {
  title: 'Demande de vérification — Paramètres',
}

export default async function VerificationDemandePage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/verification/demande')
  }

  if (user.verifie === true) {
    redirect('/parametres/verification')
  }

  const payload = await getPayload({ config })
  const { docs: paroisses } = await payload.find({
    collection: 'paroisses',
    limit: 50,
    depth: 0,
    select: { id: true, nom: true },
    overrideAccess: true,
  })

  return (
    <SettingsShell
      title="Demande de vérification"
      subtitle="Fais vérifier ton compte pour accéder à toutes les fonctionnalités"
    >
      <RequestForm
        paroisses={paroisses}
        defaultParoisseId={typeof user.paroisse === 'number' ? user.paroisse : null}
        defaultNom={user.nom}
      />
    </SettingsShell>
  )
}
