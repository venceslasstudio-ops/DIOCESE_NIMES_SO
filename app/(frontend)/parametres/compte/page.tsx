import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

import { SettingsShell } from '@/components/parametres/settings-shell'
import { ExportSection } from './export-section'
import { DeleteSection } from './delete-section'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Compte & données — Paramètres',
}

export default async function ComptePage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  let lastJob: { id: string | number; status: string; expiresAt?: string } | null = null
  let pendingDeletionAt: string | null = null
  let deletionConfirmedAt: string | null = null

  if (user) {
    // Dernier export
    const jobsRes = await payload.find({
      collection: 'export-jobs' as 'utilisateurs',
      where: { user: { equals: user.id } },
      sort: '-createdAt',
      limit: 1,
      overrideAccess: true,
    })
    const job = jobsRes.docs[0] as unknown as Record<string, unknown> | undefined
    if (job) {
      lastJob = {
        id: job.id as string | number,
        status: String(job.status),
        expiresAt: job.expiresAt as string | undefined,
      }
    }

    // Statut suppression
    const userDoc = (await payload.findByID({
      collection: 'utilisateurs',
      id: user.id,
      depth: 0,
      overrideAccess: true,
    })) as unknown as Record<string, unknown> | undefined
    pendingDeletionAt = (userDoc?.pendingDeletionAt as string | null | undefined) ?? null
    deletionConfirmedAt = (userDoc?.deletionConfirmedAt as string | null | undefined) ?? null
  }

  return (
    <SettingsShell title="Compte & données" subtitle="Exporter mes données, supprimer mon compte">
      <div className="space-y-10">
        <ExportSection lastJob={lastJob} />
        <DeleteSection
          initialPending={!!pendingDeletionAt}
          initialConfirmed={!!deletionConfirmedAt}
          initialDate={pendingDeletionAt}
        />
      </div>
    </SettingsShell>
  )
}
