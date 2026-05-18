export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

import { getLogger } from '@/lib/logger'

interface Params {
  jobId: string
}

export async function GET(req: NextRequest, { params }: { params: Promise<Params> }) {
  const { jobId } = await params
  const logger = getLogger({ requestId: 'export-download', jobId })

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  }

  const jobResult = await payload.find({
    collection: 'export-jobs' as 'utilisateurs',
    where: { id: { equals: jobId } },
    limit: 1,
    overrideAccess: true,
  })
  const job = jobResult.docs[0] as unknown as Record<string, unknown> | undefined
  if (!job) {
    return NextResponse.json({ error: 'Export introuvable' }, { status: 404 })
  }
  const jobUserId = typeof job.user === 'number' ? job.user : (job.user as { id: number }).id
  if (String(jobUserId) !== String(user.id)) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 403 })
  }

  const status = job.status as string
  if (status !== 'ready') {
    return NextResponse.json({ error: 'Export non prêt', status }, { status: 425 })
  }

  const expiresAt = job.expiresAt as string | undefined
  if (expiresAt && new Date(expiresAt) < new Date()) {
    return NextResponse.json({ error: 'Export expiré' }, { status: 410 })
  }

  const downloadUrl = job.downloadUrl as string | undefined
  if (!downloadUrl) {
    return NextResponse.json({ error: 'Lien de téléchargement manquant' }, { status: 500 })
  }

  logger.info({ userId: user.id, jobId }, 'export.downloaded')
  return NextResponse.redirect(downloadUrl, 302)
}
