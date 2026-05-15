import { getPayload } from 'payload'
import config from '@payload-config'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { digestRecipientFromUser } from '@/lib/notifications/digest-recipients'
import { renderDigest } from '@/lib/notifications/render-digest'
import type { DigestSnapshot } from '@/lib/notifications/digest-types'

export const metadata = {
  title: 'Digest hebdomadaire — Admin',
}

interface DigestRunDoc {
  id: number
  weekISO?: string
  status?: string
  recipientsCount?: number
  successCount?: number
  errorCount?: number
  previewSnapshot?: unknown
  composedAt?: string
  sentAt?: string
}

interface AdminDigestPayload {
  find(args: Record<string, unknown>): Promise<{ docs: DigestRunDoc[] }>
  update(args: Record<string, unknown>): Promise<unknown>
}

export default async function AdminDigestPage() {
  const user = await getCurrentUser()
  if (!user || !['super-admin', 'pretre'].includes(user.role)) {
    redirect('/admin')
  }

  const payload = await getPayload({ config })
  const digestPayload = payload as unknown as AdminDigestPayload
  const { docs: runs } = await digestPayload.find({
    collection: 'digest-runs',
    limit: 10,
    sort: '-createdAt',
    depth: 1,
    overrideAccess: true,
  })
  const currentRun = runs.find((run) => run.status === 'awaiting_validation')
  const recipient = digestRecipientFromUser(user, { requireOptIn: false })
  const previewHtml =
    currentRun?.previewSnapshot && recipient
      ? (await renderDigest(currentRun.previewSnapshot as DigestSnapshot, recipient)).html
      : null

  async function validateRun(formData: FormData) {
    'use server'
    const currentUser = await getCurrentUser()
    if (currentUser?.role !== 'super-admin') redirect('/admin')
    const id = Number(formData.get('id'))
    if (!Number.isFinite(id)) return
    const p = await getPayload({ config })
    await (p as unknown as AdminDigestPayload).update({
      collection: 'digest-runs',
      id,
      data: {
        status: 'validated',
        validatedAt: new Date().toISOString(),
        validatedBy: currentUser.id,
      },
      overrideAccess: true,
    })
    revalidatePath('/admin/digest')
  }

  async function cancelRun(formData: FormData) {
    'use server'
    const currentUser = await getCurrentUser()
    if (currentUser?.role !== 'super-admin') redirect('/admin')
    const id = Number(formData.get('id'))
    if (!Number.isFinite(id)) return
    const p = await getPayload({ config })
    await (p as unknown as AdminDigestPayload).update({
      collection: 'digest-runs',
      id,
      data: {
        status: 'cancelled',
        cancelledReason: 'Annulé depuis /admin/digest',
      },
      overrideAccess: true,
    })
    revalidatePath('/admin/digest')
  }

  return (
    <div className="space-y-8 p-6">
      <div>
        <h1 className="mb-2 text-2xl font-bold">Digest hebdomadaire</h1>
        <p className="text-muted-foreground text-sm">
          Prévisualisation et validation humaine avant envoi.
        </p>
      </div>

      {currentRun ? (
        <section className="space-y-4">
          <div className="bg-card rounded-lg border p-4">
            <h2 className="text-lg font-semibold">Run en attente — {currentRun.weekISO}</h2>
            <p className="text-muted-foreground text-sm">
              {currentRun.recipientsCount ?? 0} destinataire(s) prévus.
            </p>
            <div className="mt-4 flex gap-3">
              <form action={validateRun}>
                <input type="hidden" name="id" value={currentRun.id} />
                <button
                  type="submit"
                  className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium"
                >
                  Valider l&apos;envoi
                </button>
              </form>
              <form action={cancelRun}>
                <input type="hidden" name="id" value={currentRun.id} />
                <button type="submit" className="rounded-md border px-4 py-2 text-sm font-medium">
                  Annuler
                </button>
              </form>
            </div>
          </div>
          {previewHtml ? (
            <iframe
              title="Prévisualisation digest"
              className="h-[720px] w-full rounded-lg border bg-white"
              srcDoc={previewHtml}
            />
          ) : (
            <p className="text-muted-foreground text-sm">Aucun aperçu disponible pour ce run.</p>
          )}
        </section>
      ) : (
        <p className="bg-card text-muted-foreground rounded-lg border p-4 text-sm">
          Aucun run en attente de validation.
        </p>
      )}

      <section>
        <h2 className="mb-4 text-lg font-semibold">10 derniers runs</h2>
        <div className="overflow-hidden rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left">
              <tr>
                <th className="p-3">Semaine</th>
                <th className="p-3">Statut</th>
                <th className="p-3">Dest.</th>
                <th className="p-3">Succès</th>
                <th className="p-3">Erreurs</th>
                <th className="p-3">Envoyé</th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id} className="border-t">
                  <td className="p-3 font-medium">{run.weekISO}</td>
                  <td className="p-3">{run.status}</td>
                  <td className="p-3">{run.recipientsCount ?? 0}</td>
                  <td className="p-3">{run.successCount ?? 0}</td>
                  <td className="p-3">{run.errorCount ?? 0}</td>
                  <td className="p-3">
                    {run.sentAt ? new Date(run.sentAt).toLocaleString('fr-FR') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
