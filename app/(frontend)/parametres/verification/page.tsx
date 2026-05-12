import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { SettingsShell } from '@/components/parametres/settings-shell'
import { VerificationStatusCard } from './verification-status-card'
import { VerificationTimeline } from './verification-timeline'

export const metadata = {
  title: 'Vérification — Paramètres',
}

export default async function VerificationPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/connexion?next=/parametres/verification')
  }

  const payload = await getPayload({ config })

  // Récupérer la dernière demande de l'utilisateur
  const { docs } = await payload.find({
    collection: 'verification-requests',
    where: { user: { equals: user.id } },
    sort: '-createdAt',
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const latestRequest = docs[0] as
    | {
        id: number
        status: 'en_attente' | 'en_traitement' | 'accepte' | 'refuse' | 'retire'
        createdAt?: string
        decidedAt?: string
        motifRefus?: string | null
        traitePar?: number | { id: number; nom?: string } | null
        nomComplet: string
        paroisseFrequentee: number | { id: number; nom?: string }
        commentOnMeConnait?: string | null
      }
    | undefined

  const isVerified = user.verifie === true
  const hasPending =
    latestRequest &&
    (latestRequest.status === 'en_attente' || latestRequest.status === 'en_traitement')
  const wasRejected = latestRequest?.status === 'refuse'
  const wasWithdrawn = latestRequest?.status === 'retire'

  return (
    <SettingsShell
      title="Vérification du compte"
      subtitle="Confirme ton identité pour accéder à toutes les fonctionnalités"
    >
      {isVerified ? (
        <VerificationStatusCard status="verified" decidedAt={latestRequest?.decidedAt} />
      ) : hasPending ? (
        <VerificationTimeline request={latestRequest} canWithdraw />
      ) : wasRejected || wasWithdrawn ? (
        <VerificationStatusCard
          status={wasRejected ? 'rejected' : 'withdrawn'}
          motifRefus={latestRequest.motifRefus ?? undefined}
          decidedAt={latestRequest.decidedAt}
        />
      ) : (
        <VerificationStatusCard status="unverified" />
      )}
    </SettingsShell>
  )
}
