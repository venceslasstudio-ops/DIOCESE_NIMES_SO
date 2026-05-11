import { getPayload } from 'payload'
import config from '@payload-config'
import { redirect, notFound } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import Link from 'next/link'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { digestRecipientFromUser } from '@/lib/notifications/digest-recipients'
import { renderDigest } from '@/lib/notifications/render-digest'
import type { DigestSnapshot } from '@/lib/notifications/digest-types'

export const metadata = { title: 'Détail run digest — Admin' }

const STATUS_LABELS: Record<string, string> = {
  composing: 'Composition en cours',
  awaiting_validation: 'En attente de validation',
  validated: 'Validé — envoi à 21h00',
  sending: 'Envoi en cours',
  sent: 'Envoyé',
  cancelled: 'Annulé',
  error: 'Erreur',
}

const STATUS_COLORS: Record<string, string> = {
  composing: 'bg-blue-100 text-blue-800',
  awaiting_validation: 'bg-yellow-100 text-yellow-800',
  validated: 'bg-green-100 text-green-800',
  sending: 'bg-purple-100 text-purple-800',
  sent: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-red-100 text-red-700',
  error: 'bg-red-200 text-red-900',
}

interface Props {
  params: Promise<{ runId: string }>
  searchParams: Promise<{ result?: string; msg?: string }>
}

export default async function AdminDigestRunPage({ params, searchParams }: Props) {
  const { runId: runIdStr } = await params
  const { result, msg } = await searchParams

  const user = await getCurrentUser()
  if (!user || !['super-admin', 'pretre'].includes(user.role)) {
    redirect('/admin')
  }

  const runId = Number(runIdStr)
  if (!Number.isFinite(runId) || runId <= 0) notFound()

  const payload = await getPayload({ config })

  const runResult = await payload.find({
    collection: 'digest-runs',
    where: { id: { equals: runId } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })

  const run = runResult.docs[0]
  if (!run) notFound()

  const recipient = digestRecipientFromUser(user, { requireOptIn: false })

  let previewHtml: string | null = null
  if (run.previewSnapshot && recipient) {
    try {
      const rendered = await renderDigest(
        run.previewSnapshot as unknown as DigestSnapshot,
        recipient,
      )
      previewHtml = rendered.html
    } catch {
      // snapshot corrupted or schema mismatch — preview unavailable, page still renders
    }
  }

  const statusLabel = STATUS_LABELS[run.status] ?? run.status
  const statusColor = STATUS_COLORS[run.status] ?? 'bg-gray-100 text-gray-700'
  const isActionable = ['awaiting_validation', 'validated'].includes(run.status)

  const snapshot = run.previewSnapshot as unknown as DigestSnapshot | null
  const sectionCounts = snapshot
    ? {
        annonces: snapshot.sections.annoncesNouvelles.reduce((s, g) => s + g.items.length, 0),
        evenements: snapshot.sections.evenementsAVenir.reduce((s, g) => s + g.items.length, 0),
        homelies: snapshot.sections.homeliesPubliees.length,
        missions: snapshot.sections.missionsOuvertes.length,
        intentions: snapshot.sections.intentionsRecentes.length,
        vieParoisse: snapshot.sections.vieParoisse.length,
      }
    : null

  // Server actions — re-read run to guard against stale UI / direct form posts
  async function validateAction(formData: FormData) {
    'use server'
    const currentUser = await getCurrentUser()
    if (!currentUser || !['super-admin', 'pretre'].includes(currentUser.role)) redirect('/admin')
    const id = Number(formData.get('id'))
    if (!Number.isFinite(id)) return
    const p = await getPayload({ config })
    const existing = await p.find({
      collection: 'digest-runs',
      where: { id: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const currentRun = existing.docs[0]
    if (currentRun?.status !== 'awaiting_validation') {
      redirect(
        `/admin/digest/${String(id)}?result=error&msg=${encodeURIComponent('Ce run ne peut pas être validé (statut incompatible).')}`,
      )
    }
    await p.update({
      collection: 'digest-runs',
      id,
      data: {
        status: 'validated',
        validatedAt: new Date().toISOString(),
        validatedBy: currentUser.id,
      },
      overrideAccess: true,
    })
    revalidatePath(`/admin/digest/${String(id)}`)
    redirect(
      `/admin/digest/${String(id)}?result=validated&msg=${encodeURIComponent('Digest validé — sera envoyé à 21h00.')}`,
    )
  }

  async function cancelAction(formData: FormData) {
    'use server'
    const currentUser = await getCurrentUser()
    if (!currentUser || !['super-admin', 'pretre'].includes(currentUser.role)) redirect('/admin')
    const id = Number(formData.get('id'))
    const rawReason = formData.get('reason')
    const reason = (
      typeof rawReason === 'string' ? rawReason : 'Annulé depuis le dashboard admin'
    ).slice(0, 1000)
    if (!Number.isFinite(id)) return
    const p = await getPayload({ config })
    const existing = await p.find({
      collection: 'digest-runs',
      where: { id: { equals: id } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const currentRun = existing.docs[0]
    if (!currentRun || !['awaiting_validation', 'validated'].includes(currentRun.status)) {
      redirect(
        `/admin/digest/${String(id)}?result=error&msg=${encodeURIComponent('Ce run ne peut plus être annulé (statut incompatible).')}`,
      )
    }
    await p.update({
      collection: 'digest-runs',
      id,
      data: {
        status: 'cancelled',
        cancelledReason: reason,
        cancelledBy: currentUser.id,
      },
      overrideAccess: true,
    })
    revalidatePath(`/admin/digest/${String(id)}`)
    redirect(
      `/admin/digest/${String(id)}?result=cancelled&msg=${encodeURIComponent('Digest annulé.')}`,
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      {/* Breadcrumb */}
      <nav aria-label="Fil d'Ariane" className="text-muted-foreground text-sm">
        <Link href="/admin/digest" className="hover:text-foreground underline">
          Tous les runs
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{run.weekISO}</span>
      </nav>

      {/* Feedback message */}
      {result && msg ? (
        <div
          role="alert"
          className={`rounded-lg border p-4 text-sm font-medium ${result === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-green-300 bg-green-50 text-green-800'}`}
        >
          {decodeURIComponent(msg)}
        </div>
      ) : null}

      {/* Header */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold">Digest {run.weekISO}</h1>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}
        >
          {statusLabel}
        </span>
      </div>

      {/* Stats */}
      <section aria-labelledby="stats-heading" className="bg-card space-y-4 rounded-lg border p-4">
        <h2 id="stats-heading" className="sr-only">
          Statistiques du run
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Semaine" value={run.weekISO} />
          <Stat
            label="Composé le"
            value={run.composedAt ? new Date(run.composedAt).toLocaleString('fr-FR') : '—'}
          />
          <Stat label="Destinataires prévus" value={String(run.recipientsCount)} />
          <Stat
            label="Validé le"
            value={run.validatedAt ? new Date(run.validatedAt).toLocaleString('fr-FR') : '—'}
          />
        </div>
        {sectionCounts ? (
          <div className="grid grid-cols-3 gap-3 border-t pt-2 sm:grid-cols-6">
            <Stat label="Annonces" value={String(sectionCounts.annonces)} />
            <Stat label="Événements" value={String(sectionCounts.evenements)} />
            <Stat label="Homélies" value={String(sectionCounts.homelies)} />
            <Stat label="Missions" value={String(sectionCounts.missions)} />
            <Stat label="Intentions" value={String(sectionCounts.intentions)} />
            <Stat label="Vie paroisse" value={String(sectionCounts.vieParoisse)} />
          </div>
        ) : null}
      </section>

      {/* Actions */}
      {isActionable ? (
        <section
          aria-labelledby="actions-heading"
          className="bg-card space-y-4 rounded-lg border p-4"
        >
          <h2 id="actions-heading" className="text-lg font-semibold">
            Actions
          </h2>
          {run.status === 'awaiting_validation' ? (
            <div className="flex flex-wrap gap-3">
              <form action={validateAction}>
                <input type="hidden" name="id" value={run.id} />
                <button
                  type="submit"
                  className="rounded-md bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500 focus-visible:ring-offset-2"
                  aria-label="Valider l'envoi du digest"
                >
                  ✅ Valider l&apos;envoi
                </button>
              </form>
              <form action={cancelAction}>
                <input type="hidden" name="id" value={run.id} />
                <input type="hidden" name="reason" value="Annulé depuis le dashboard admin" />
                <button
                  type="submit"
                  className="rounded-md border border-red-300 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
                  aria-label="Annuler l'envoi du digest"
                >
                  ❌ Annuler
                </button>
              </form>
            </div>
          ) : null}
          {run.status === 'validated' ? (
            <div className="space-y-3">
              <p className="rounded-md bg-green-50 px-4 py-3 text-sm text-green-800">
                ✅ Ce digest sera envoyé à 21h00 ce mercredi.
              </p>
              <form action={cancelAction}>
                <input type="hidden" name="id" value={run.id} />
                <input
                  type="hidden"
                  name="reason"
                  value="Annulé après validation depuis le dashboard admin"
                />
                <button
                  type="submit"
                  className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
                  aria-label="Annuler malgré la validation"
                >
                  ❌ Annuler malgré tout
                </button>
              </form>
            </div>
          ) : null}
        </section>
      ) : null}

      {run.status === 'cancelled' && run.cancelledReason ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <strong>Motif d&apos;annulation :</strong> {run.cancelledReason}
        </p>
      ) : null}

      {/* Preview */}
      <section aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="mb-4 text-lg font-semibold">
          Aperçu email
        </h2>
        {previewHtml ? (
          <iframe
            title="Prévisualisation du digest hebdomadaire"
            className="h-[800px] w-full rounded-lg border bg-white"
            srcDoc={previewHtml}
            sandbox="allow-same-origin"
          />
        ) : (
          <p className="bg-card text-muted-foreground rounded-lg border p-4 text-sm">
            Aucun aperçu disponible pour ce run.
          </p>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-muted-foreground text-xs tracking-wide uppercase">{label}</p>
      <p className="mt-1 text-sm font-semibold">{value}</p>
    </div>
  )
}
