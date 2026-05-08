import path from 'path'
import { fileURLToPath } from 'url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { s3Storage } from '@payloadcms/storage-s3'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { Annonces } from './collections/Annonces'
import { AuditLogs } from './collections/AuditLogs'
import { Medias } from './collections/Medias'
import { ModerationTickets } from './collections/ModerationTickets'
import { Paroisses } from './collections/Paroisses'
import { Utilisateurs } from './collections/Utilisateurs'
import { VieParoisse } from './collections/VieParoisse'
import { Branding } from './globals/Branding'
import { LegalTexts } from './globals/LegalTexts'
import { Settings } from './globals/Settings'
import { BadwordList } from './globals/BadwordList'
import { getEnv } from './lib/env'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const env = getEnv()

export default buildConfig({
  secret: env.PAYLOAD_SECRET,

  admin: {
    user: Utilisateurs.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' — Paroisse Nîmes Sud-Ouest',
    },
    components: {
      beforeDashboard: ['@/components/admin/FlaggedCommentsLink'],
    },
  },

  collections: [Utilisateurs, Medias, Paroisses, VieParoisse, Annonces, ModerationTickets, AuditLogs],
  globals: [Settings, Branding, LegalTexts, BadwordList],

  editor: lexicalEditor({}),

  // Runtime utilise DATABASE_URL (pooler 6543 en prod). DATABASE_URL_MIGRATE
  // n'est consommée qu'en CLI de migration (cf. AC-13 / Dev Notes story 1.3).
  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
      max: env.NODE_ENV === 'production' ? 1 : 10,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
  }),

  sharp,

  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },

  graphQL: {
    disable: true,
  },

  cors: [env.NEXT_PUBLIC_SITE_URL],
  csrf: [env.NEXT_PUBLIC_SITE_URL],

  plugins: [
    // Supabase Storage via API S3-compatible. Le plugin n'est actif que si
    // les credentials sont définis — en dev sans bucket configuré, Payload
    // tombe en local filesystem (`upload.staticDir`).
    ...(env.SUPABASE_STORAGE_ENDPOINT && env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
      ? [
          s3Storage({
            collections: { medias: true },
            bucket: env.S3_BUCKET_MEDIAS,
            config: {
              endpoint: env.SUPABASE_STORAGE_ENDPOINT,
              credentials: {
                accessKeyId: env.S3_ACCESS_KEY_ID,
                secretAccessKey: env.S3_SECRET_ACCESS_KEY,
              },
              region: env.S3_REGION,
              forcePathStyle: true,
            },
          }),
        ]
      : []),
  ],
})
