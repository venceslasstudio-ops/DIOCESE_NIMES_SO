import { readFile } from 'fs/promises'

import type { CollectionConfig, PayloadRequest } from 'payload'

import { getEnv } from '../lib/env'

const ALLOWED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/svg+xml',
] as const

const ALLOWED_AUDIO_MIMES = [
  'audio/mpeg',
  'audio/mp4',
  'audio/wav',
  'audio/ogg',
  'audio/m4a',
  'audio/aac',
] as const

const ALLOWED_PDF_MIMES = ['application/pdf'] as const

const ALLOWED_MIMES = [...ALLOWED_IMAGE_MIMES, ...ALLOWED_AUDIO_MIMES, ...ALLOWED_PDF_MIMES]

interface AuthedUser {
  id: number | string
  role?: string | null
}

const canDraft = (user: AuthedUser | null | undefined): boolean =>
  !!user && ['super-admin', 'pretre', 'contributeur'].includes(user.role ?? '')

const canPublish = (user: AuthedUser | null | undefined): boolean =>
  !!user && ['super-admin', 'pretre'].includes(user.role ?? '')

const canModerate = (user: AuthedUser | null | undefined): boolean =>
  !!user && ['super-admin', 'moderateur'].includes(user.role ?? '')

const isImage = (mime?: string | null): boolean => !!mime && mime.startsWith('image/')
const isAudio = (mime?: string | null): boolean => !!mime && mime.startsWith('audio/')
const isPdf = (mime?: string | null): boolean => mime === 'application/pdf'

const getMaxBytes = (mime?: string | null): number => {
  const env = getEnv()
  if (isImage(mime)) return env.MEDIAS_MAX_IMAGE_BYTES
  if (isAudio(mime)) return env.MEDIAS_MAX_AUDIO_BYTES
  if (isPdf(mime)) return env.MEDIAS_MAX_PDF_BYTES
  // Unreachable — ALLOWED_MIMES allowlist guards before this call
  throw new Error(`getMaxBytes: MIME inattendu "${String(mime)}" — vérifier ALLOWED_MIMES`)
}

/**
 * Collection Medias — uploads stockés sur Supabase Storage (S3 API).
 *
 * Story 1.8. Le champ `paroisse` (relation → paroisses) est volontairement
 * absent : la collection `Paroisses` est livrée par la story 1.6. À ajouter
 * dans cette story (cf. deferred-work.md) sans rupture de migration.
 */
export const Medias: CollectionConfig = {
  slug: 'medias',
  labels: {
    singular: 'Média',
    plural: 'Médias',
  },
  admin: {
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'category', 'alt', 'mimeType', 'filesize', 'updatedAt'],
    description:
      'Médias (images, audio homélies, PDF). Stockés sur Supabase Storage, servis via CDN.',
  },
  access: {
    // Les URLs CDN sont publiques par design — pas de fuite, on ne sert
    // que des médias déjà publiés via les contenus rattachés.
    read: () => true,
    create: ({ req: { user } }) => canDraft(user),
    update: ({ req: { user } }) => {
      if (!user) return false
      if (canPublish(user) || canModerate(user)) return true
      return { uploadedBy: { equals: user.id } }
    },
    delete: ({ req: { user } }) => {
      if (!user) return false
      if (canPublish(user) || canModerate(user)) return true
      return { uploadedBy: { equals: user.id } }
    },
  },
  upload: {
    staticDir: 'media',
    mimeTypes: [...ALLOWED_MIMES],
    // Sharp génère ces variantes au moment de l'upload (dev). En prod
    // serverless, on basculera sur Supabase Image Transformations (story 1.13).
    imageSizes: [
      {
        name: 'thumbnail',
        width: 200,
        height: 200,
        fit: 'cover',
        position: 'centre',
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
      {
        name: 'card',
        width: 400,
        height: 300,
        fit: 'cover',
        position: 'centre',
        formatOptions: { format: 'webp', options: { quality: 85 } },
      },
      {
        name: 'feature',
        width: 800,
        height: 600,
        fit: 'cover',
        formatOptions: { format: 'webp', options: { quality: 88 } },
      },
      {
        name: 'hero',
        width: 1600,
        height: 900,
        fit: 'cover',
        formatOptions: { format: 'webp', options: { quality: 90 } },
      },
      {
        name: 'og',
        width: 1200,
        height: 630,
        fit: 'cover',
        formatOptions: { format: 'jpeg', options: { quality: 85 } },
      },
    ],
    adminThumbnail: 'thumbnail',
    crop: true,
    focalPoint: true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Texte alternatif',
      admin: {
        description:
          "Description accessibilité (WCAG AAA). Décrire le contenu visuel pour les lecteurs d'écran.",
      },
    },
    {
      name: 'caption',
      type: 'text',
      label: 'Légende',
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'autre',
      options: [
        { label: 'Image annonce', value: 'image-annonce' },
        { label: 'Image événement', value: 'image-evenement' },
        { label: 'Audio homélie', value: 'audio-homelie' },
        { label: 'PDF groupe', value: 'pdf-groupe' },
        { label: 'Photo paroisse', value: 'photo-paroisse' },
        { label: 'Photo vie de paroisse', value: 'photo-vie-paroisse' },
        { label: 'Autre', value: 'autre' },
      ],
      index: true,
    },
    {
      name: 'paroisse',
      type: 'relationship',
      relationTo: 'paroisses',
      hasMany: false,
      admin: {
        description: 'Rattachement paroisse (utile pour quotas + access control multi-paroisse).',
        position: 'sidebar',
      },
    },
    {
      name: 'uploadedBy',
      type: 'relationship',
      relationTo: 'utilisateurs',
      hasMany: false,
      admin: {
        readOnly: true,
        description: 'Auto-rempli depuis req.user au upload.',
        position: 'sidebar',
      },
    },
    {
      name: 'uploadedAt',
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
      },
    },
  ],
  hooks: {
    // Sert les médias via le CDN public Supabase (bucket `medias` public)
    // plutôt que la route proxy `/api/medias/file/...` : plus rapide (CDN, pas
    // de fonction serverless par image), cacheable, et indépendant de l'état de
    // l'adapter S3 sur l'hôte. Le domaine est whitelisté dans next.config
    // (remotePatterns *.supabase.co/storage/v1/object/public/**).
    afterRead: [
      ({ doc }) => {
        const d = doc as {
          filename?: unknown
          url?: string
          sizes?: Record<string, unknown>
        } | null
        const env = getEnv()
        const base = (env.NEXT_PUBLIC_SUPABASE_URL ?? env.SUPABASE_URL)?.replace(/\/$/, '')
        const bucket = env.S3_BUCKET_MEDIAS
        if (base && d && typeof d === 'object') {
          const publicUrl = (filename: unknown): string | undefined =>
            typeof filename === 'string' && filename.length > 0
              ? `${base}/storage/v1/object/public/${bucket}/${encodeURIComponent(filename)}`
              : undefined
          const top = publicUrl(d.filename)
          if (top) d.url = top
          if (d.sizes && typeof d.sizes === 'object') {
            for (const size of Object.values(d.sizes)) {
              if (size && typeof size === 'object') {
                const s = size as { filename?: unknown; url?: string }
                const u = publicUrl(s.filename)
                if (u) s.url = u
              }
            }
          }
        }
        return d
      },
    ],
    beforeValidate: [
      ({ req, data }) => {
        const file = (req as PayloadRequest & { file?: { mimetype?: string; size?: number } }).file
        if (!file) return data
        const mime = file.mimetype
        if (!mime || !ALLOWED_MIMES.includes(mime as (typeof ALLOWED_MIMES)[number])) {
          throw new Error(
            `Type MIME non autorisé : ${mime || 'inconnu'}. Autorisés : ${ALLOWED_MIMES.join(', ')}`,
          )
        }
        const max = getMaxBytes(mime)
        if (typeof file.size === 'number' && file.size > max) {
          const mb = (max / (1024 * 1024)).toFixed(0)
          throw new Error(
            `Fichier trop volumineux (${(file.size / 1024 / 1024).toFixed(1)} Mo). Limite : ${mb} Mo.`,
          )
        }
        return data
      },
    ],
    beforeChange: [
      async ({ req, data, operation }) => {
        const file = (
          req as PayloadRequest & {
            file?: { mimetype?: string; data?: Buffer; tempFilePath?: string; size?: number }
          }
        ).file

        if (file?.mimetype === 'image/svg+xml') {
          // Read SVG content — may be in-memory Buffer or a temp file for large uploads
          let svgContent: string | null = null
          if (file.data instanceof Buffer) {
            svgContent = file.data.toString('utf8')
          } else if (typeof file.tempFilePath === 'string') {
            svgContent = await readFile(file.tempFilePath, 'utf8')
          }
          if (svgContent === null) {
            throw new Error('SVG rejeté : impossible de lire le contenu du fichier.')
          }

          const { sanitizeSvg, isSvgSafe } = await import('../lib/medias/sanitize-svg')
          const cleaned = sanitizeSvg(svgContent)
          if (!isSvgSafe(cleaned)) {
            throw new Error('SVG rejeté : contenu actif détecté après sanitization.')
          }

          const cleanedBuffer = Buffer.from(cleaned, 'utf8')
          file.data = cleanedBuffer
          // Keep file.size in sync so the stored filesize value is accurate
          if (typeof file.size === 'number') {
            file.size = cleanedBuffer.length
          }
        }

        if (operation === 'create') {
          const user = req.user as AuthedUser | undefined | null
          if (user) {
            // Always overwrite — ??= would let a client forge uploadedBy
            data.uploadedBy = user.id
          }
          data.uploadedAt = new Date().toISOString()
        }
        return data
      },
    ],
    afterChange: [
      async ({ req, doc, operation }) => {
        if (operation !== 'create') return
        try {
          const env = getEnv()

          // Extract relation ID whether doc.paroisse is a raw ID or a populated object
          const getRelId = (val: unknown): string | null => {
            if (val === null || val === undefined) return null
            if (typeof val === 'string' || typeof val === 'number') return String(val)
            if (typeof val === 'object' && 'id' in val) return String(val.id)
            return null
          }
          const paroisseId = getRelId((doc as { paroisse?: unknown }).paroisse)

          // Raw aggregate query — avoids loading all docs into memory
          const pool = (
            req.payload.db as unknown as {
              pool: {
                query: (sql: string, values?: unknown[]) => Promise<{ rows: { total: string }[] }>
              }
            }
          ).pool
          const sql = paroisseId
            ? 'SELECT COALESCE(SUM(filesize), 0)::bigint AS total FROM medias WHERE paroisse_id = $1'
            : 'SELECT COALESCE(SUM(filesize), 0)::bigint AS total FROM medias WHERE paroisse_id IS NULL'
          const { rows } = await pool.query(sql, paroisseId ? [paroisseId] : [])
          const totalSize = Number(rows[0]?.total ?? 0)

          if (totalSize > env.MEDIAS_PAROISSE_QUOTA_BYTES) {
            const mb = (totalSize / 1024 / 1024).toFixed(1)
            const seuil = (env.MEDIAS_PAROISSE_QUOTA_BYTES / 1024 / 1024).toFixed(0)
            const scope = paroisseId ? `paroisse ${paroisseId}` : 'médias sans paroisse'
            req.payload.logger.warn(
              `[medias-quota] ${scope} : ${mb} Mo dépasse le seuil ${seuil} Mo (doc id=${String((doc as { id: number | string }).id)})`,
            )
          }
        } catch (err) {
          req.payload.logger.error({ err }, '[medias-quota] échec de la vérification quota')
        }
      },
    ],
  },
}

export default Medias
