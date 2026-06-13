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
import { AelfCache } from './collections/AelfCache'
import { Homelies } from './collections/Homelies'
import { Evenements } from './collections/Evenements'
import { Inscriptions } from './collections/Inscriptions'
import { IntentionsPriere } from './collections/IntentionsPriere'
import { Groupes } from './collections/Groupes'
import { Missions } from './collections/Missions'
import { PetitesAnnonces } from './collections/PetitesAnnonces'
import { Notifications } from './collections/Notifications'
import { DigestRuns } from './collections/DigestRuns'
import { DigestDeliveries } from './collections/DigestDeliveries'
import { NewsletterSubscribers } from './collections/NewsletterSubscribers'
import { CalendarTokens } from './collections/CalendarTokens'
import { BlockedUsers } from './collections/BlockedUsers'
import { VerificationRequests } from './collections/VerificationRequests'
import { FeuillesParoissiales } from './collections/FeuillesParoissiales'
import { CampagnesDonationsCache } from './collections/CampagnesDonationsCache'
import { WpSyncQueue } from './collections/WpSyncQueue'
import { Branding } from './globals/Branding'
import { CGU } from './globals/CGU'
import { Confidentialite } from './globals/Confidentialite'
import { LegalRevocationFlag } from './globals/LegalRevocationFlag'
import { LegalTexts } from './globals/LegalTexts'
import { MentionsLegales } from './globals/MentionsLegales'
import { Settings } from './globals/Settings'
import { BadwordList } from './globals/BadwordList'
import { ContactsUrgence } from './globals/ContactsUrgence'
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

  collections: [
    Utilisateurs,
    Medias,
    Paroisses,
    VieParoisse,
    Annonces,
    ModerationTickets,
    AuditLogs,
    AelfCache,
    Homelies,
    IntentionsPriere,
    Evenements,
    Inscriptions,
    Groupes,
    Missions,
    PetitesAnnonces,
    Notifications,
    DigestRuns,
    DigestDeliveries,
    NewsletterSubscribers,
    CalendarTokens,
    BlockedUsers,
    VerificationRequests,
    FeuillesParoissiales,
    CampagnesDonationsCache,
    WpSyncQueue,
  ],
  globals: [
    Settings,
    Branding,
    LegalTexts,
    MentionsLegales,
    CGU,
    Confidentialite,
    LegalRevocationFlag,
    BadwordList,
    ContactsUrgence,
  ],

  editor: lexicalEditor({}),

  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
      // En build (`next build`), un seul worker peut être bloqué sur un pool
      // saturé à max=1. On élève à 5 pour la phase build et on raccourcit
      // le timeout de connexion pour fail-fast.
      max:
        process.env.NEXT_PHASE === 'phase-production-build'
          ? 5
          : env.NODE_ENV === 'production'
            ? 1
            : 10,
      // En build : 5s pour fail-fast (évite les hangs silencieux décrits plus
      // haut). En runtime serverless Vercel : 15s, car une instance froide met
      // ~5s à établir sa 1re connexion via le pooler Supabase — un timeout à 5s
      // produisait des échecs de connexion au cold start (ex. /api/health 503,
      // « timeout exceeded when trying to connect »).
      connectionTimeoutMillis: process.env.NEXT_PHASE === 'phase-production-build' ? 5000 : 15000,
      idleTimeoutMillis: 30000,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: false,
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
