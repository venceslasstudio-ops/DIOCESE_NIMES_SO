export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { createClient } from '@supabase/supabase-js'
import JSZip from 'jszip'

import { verifyCronToken } from '@/lib/push/cron-auth'
import { getLogger } from '@/lib/logger'
import { getSupabasePublicConfig, getSupabaseSecretKey } from '@/lib/env'
import { collectUserData } from '@/lib/account/collect-user-data'
import { buildExportFiles } from '@/lib/account/build-export-zip'
import { sendEmail } from '@/lib/email/resend'

export async function POST(req: NextRequest) {
  const logger = getLogger({ requestId: 'cron-export-run' })

  if (!verifyCronToken(req.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const payload = await getPayload({ config })

  // Récupérer les jobs queued
  const jobsRes = await payload.find({
    collection: 'export-jobs' as 'utilisateurs',
    where: { status: { equals: 'queued' } },
    limit: 10,
    overrideAccess: true,
  })

  const jobs = jobsRes.docs as unknown as Record<string, unknown>[]
  const results: { jobId: unknown; status: string }[] = []

  for (const job of jobs) {
    const jobId = job.id
    const userId = typeof job.user === 'number' ? job.user : (job.user as { id: number }).id

    logger.info({ jobId, userId }, 'export.started')
    const startMs = Date.now()

    try {
      // Update running
      await payload.update({
        collection: 'export-jobs' as 'utilisateurs',
        id: jobId as string | number,
        data: { status: 'running' } as unknown as Record<string, unknown>,
        overrideAccess: true,
      })

      // Collecter données
      const data = await collectUserData(payload, userId)

      // Construire fichiers
      const files = buildExportFiles(String(userId), data)

      // Créer le ZIP en mémoire avec jszip
      const zip = new JSZip()
      for (const [name, content] of files) {
        zip.file(name, content)
      }

      // Ajouter la photo de profil si présente
      const photoUrl = data.profile.photoUrl as string | undefined
      if (photoUrl) {
        try {
          const res = await fetch(photoUrl)
          if (res.ok) {
            const blob = await res.arrayBuffer()
            const ext = photoUrl.split('.').pop()?.split('?')[0] ?? 'webp'
            zip.file(`medias/avatar.${ext}`, Buffer.from(blob))
          }
        } catch (err) {
          logger.warn({ userId, photoUrl, err }, 'export.photo.fetch.failed')
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' })
      const storageKey = `users/${userId.toString()}/export-${Date.now().toString()}.zip`

      // Upload vers Supabase Storage bucket privé "exports"
      const { url } = getSupabasePublicConfig()
      const key = getSupabaseSecretKey()
      const supabase = createClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const { error: uploadError } = await supabase.storage
        .from('exports')
        .upload(storageKey, zipBuffer, { contentType: 'application/zip', upsert: true })
      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`)
      }

      // Générer signed URL 24h
      const { data: signedData, error: signedError } = await supabase.storage
        .from('exports')
        .createSignedUrl(storageKey, 24 * 3600)
      if (signedError) {
        throw new Error(`Signed URL failed: ${signedError.message}`)
      }
      const downloadUrl = signedData.signedUrl

      const completedAt = new Date().toISOString()
      const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()

      await payload.update({
        collection: 'export-jobs' as 'utilisateurs',
        id: jobId as string | number,
        data: {
          status: 'ready',
          storageKey,
          completedAt,
          expiresAt,
          sizeBytes: zipBuffer.length,
          downloadUrl,
        } as unknown as Record<string, unknown>,
        overrideAccess: true,
      })

      // Email ready
      try {
        const { default: ExportReadyEmail } = await import('@/emails/export-ready')
        const React = await import('react')
        const userDoc = await payload.findByID({
          collection: 'utilisateurs',
          id: userId,
          depth: 0,
          overrideAccess: true,
        })
        const userEmail = (userDoc as unknown as Record<string, unknown>).email as
          | string
          | undefined
        if (userEmail) {
          await sendEmail({
            to: userEmail,
            subject: 'Tes données sont prêtes',
            react: React.createElement(ExportReadyEmail, {
              jobId: String(jobId),
              expiresAt: new Date(expiresAt).toLocaleDateString('fr-FR'),
            }),
          })
        }
      } catch (err) {
        logger.warn({ jobId, err }, 'export.email.ready.failed')
      }

      const durationMs = Date.now() - startMs
      logger.info({ jobId, userId, sizeBytes: zipBuffer.length, durationMs }, 'export.completed')
      results.push({ jobId, status: 'ready' })
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      logger.error({ jobId, userId, err: msg }, 'export.failed')
      await payload.update({
        collection: 'export-jobs' as 'utilisateurs',
        id: jobId as string | number,
        data: { status: 'failed', errorMessage: msg.slice(0, 500) } as unknown as Record<
          string,
          unknown
        >,
        overrideAccess: true,
      })

      // Email failed
      try {
        const userDoc = await payload.findByID({
          collection: 'utilisateurs',
          id: userId,
          depth: 0,
          overrideAccess: true,
        })
        const userEmail = (userDoc as unknown as Record<string, unknown>).email as
          | string
          | undefined
        if (userEmail) {
          const { default: ExportQueuedEmail } = await import('@/emails/export-queued')
          const React = await import('react')
          await sendEmail({
            to: userEmail,
            subject: 'Erreur lors de la préparation de ton export',
            react: React.createElement(ExportQueuedEmail, { jobId: String(jobId) }),
          })
        }
      } catch {
        // ignore email failure
      }

      results.push({ jobId, status: 'failed' })
    }
  }

  return NextResponse.json({ ok: true, processed: results.length, results })
}
