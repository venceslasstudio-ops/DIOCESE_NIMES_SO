import { headers } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

import { Mail } from 'lucide-react'

import { SettingsShell } from '@/components/parametres/settings-shell'
import { DeleteSection } from './delete-section'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Compte & données — Paramètres',
}

export default async function ComptePage() {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })

  let pendingDeletionAt: string | null = null
  let deletionConfirmedAt: string | null = null

  if (user) {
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
        <section aria-labelledby="export-heading">
          <h2
            id="export-heading"
            className="mb-4 text-xl font-semibold text-[var(--color-text-primary)]"
          >
            Mes données
          </h2>
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6">
            <p className="font-medium text-[var(--color-text-primary)]">Exporter mes données</p>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              Vous pouvez demander une copie complète de vos données personnelles (profil,
              commentaires, inscriptions, messages). Écrivez-nous et nous vous l&apos;enverrons sous
              30 jours, conformément au RGPD.
            </p>
            <a
              href="mailto:contact@nimes-sud-ouest.catholique.fr?subject=Demande%20d%27export%20de%20mes%20donn%C3%A9es%20(RGPD)"
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)]"
            >
              <Mail size={16} aria-hidden="true" />
              Demander mon export par e-mail
            </a>
          </div>
        </section>
        <DeleteSection
          initialPending={!!pendingDeletionAt}
          initialConfirmed={!!deletionConfirmedAt}
          initialDate={pendingDeletionAt}
        />
      </div>
    </SettingsShell>
  )
}
