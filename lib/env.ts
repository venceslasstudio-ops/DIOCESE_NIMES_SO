import { z } from 'zod'

const postgresUrlMessage = 'doit être une URL Postgres valide (postgres:// ou postgresql://)'

const postgresUrl = z
  .string()
  .refine((val) => /^postgres(ql)?:\/\//.test(val), `URL ${postgresUrlMessage}`)

const envSchema = z
  .object({
    DATABASE_URL: postgresUrl,
    DATABASE_URL_MIGRATE: postgresUrl.optional(),
    PAYLOAD_SECRET: z
      .string()
      .min(32, 'PAYLOAD_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)'),
    NEXT_PUBLIC_SITE_URL: z.url('NEXT_PUBLIC_SITE_URL doit être une URL valide'),
    NEXT_PUBLIC_CANONICAL_HOST: z.string().min(1).default('nimes-sud.catholique.fr'),
    // URL interne serveur (hooks, crons, queue). Fallback sur NEXT_PUBLIC_SITE_URL si absent.
    SITE_URL: z.url('SITE_URL doit être une URL valide').optional(),
    // Supabase Auth + storage. Nouveau format : sb_publishable_* (client),
    // sb_secret_* (server only — JAMAIS exposée au bundle client).
    // Les anciens noms anon / service_role restent acceptés en fallback.
    SUPABASE_URL: z.url('SUPABASE_URL doit être une URL valide').optional(),
    SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    SUPABASE_SECRET_KEY: z.string().min(1).optional(),
    SUPABASE_ANON_KEY: z.string().min(1).optional(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    SUPABASE_PROJECT_REF: z.string().min(1).optional(),
    SEED_ADMIN_EMAIL: z.email().optional(),
    SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
    // Supabase Storage (S3-compatible API). Story 1.8.
    // Endpoint format : https://[ref].supabase.co/storage/v1/s3
    // Credentials : générés depuis Supabase Dashboard → Project Settings → Storage → S3 Access Keys.
    SUPABASE_STORAGE_ENDPOINT: z.url().optional(),
    S3_ACCESS_KEY_ID: z.string().min(1).optional(),
    S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    S3_BUCKET_MEDIAS: z.string().min(1).default('medias'),
    S3_BUCKET_FEUILLES: z.string().min(1).default('feuilles-paroissiales'),
    S3_REGION: z.string().min(1).default('eu-west-3'),
    // Quotas (en octets) — peuvent être surchargés en prod si tier upgradé.
    MEDIAS_MAX_IMAGE_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(10 * 1024 * 1024),
    MEDIAS_MAX_AUDIO_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(50 * 1024 * 1024),
    MEDIAS_MAX_PDF_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(20 * 1024 * 1024),
    MEDIAS_PAROISSE_QUOTA_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(100 * 1024 * 1024),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    NEXT_PUBLIC_ENVIRONMENT: z
      .enum(['development', 'staging', 'production'])
      .default('development'),
    // ─── Resend (email transactionnel + newsletter) ──────────
    RESEND_API_KEY: z.string().min(1).optional(),
    // Plan Resend actif — détermine la limite d'envoi quotidienne.
    // Valeurs : trial (50/j) | free (100/j) | pro (50 000/j) | premium (1 000 000/j)
    // Ref : https://resend.com/pricing
    RESEND_PLAN: z.enum(['trial', 'free', 'pro', 'premium']).default('trial'),
    RESEND_FROM_EMAIL: z.email().default('ne-pas-repondre@mail.nimes-sud.catholique.fr'),
    RESEND_REPLY_TO: z.email().default('contact@nimes-sud.catholique.fr'),
    DIGEST_UNSUBSCRIBE_SECRET: z
      .string()
      .min(
        32,
        'DIGEST_UNSUBSCRIBE_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)',
      )
      .default('dev-digest-unsubscribe-secret-change-me'),
    // ─── Newsletter (double opt-in) ───────────────────────────
    NEWSLETTER_TOKEN_SECRET: z
      .string()
      .min(
        32,
        'NEWSLETTER_TOKEN_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)',
      )
      .default('dev-newsletter-token-secret-change-me-in-production'),
    NEWSLETTER_IP_SALT: z
      .string()
      .min(16, 'NEWSLETTER_IP_SALT doit contenir au moins 16 caractères')
      .default('dev-newsletter-ip-salt-change-me'),
    FEUILLE_IP_SALT: z
      .string()
      .min(16, 'FEUILLE_IP_SALT doit contenir au moins 16 caractères')
      .default('dev-feille-ip-salt-change-me'),
    FEUILLE_DEBOUNCE_MS: z.coerce.number().int().positive().default(45000),
    // URL absolue du logo diocèse (PNG/SVG transparent) intégré en en-tête de la feuille paroissiale.
    // Optionnel : si absent, l'en-tête PDF affiche uniquement le logo paroisse.
    DIOCESE_LOGO_URL: z.url('DIOCESE_LOGO_URL doit être une URL valide').optional(),
    RESEND_WEBHOOK_SECRET: z.string().min(1).optional(),
    // ─── JWT annulation inscription ───────────────────────────
    INSCRIPTION_CANCEL_SECRET: z
      .string()
      .min(
        32,
        'INSCRIPTION_CANCEL_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)',
      )
      .optional(),
    // ─── Plausible (analytics cookie-less) ──────────────────
    NEXT_PUBLIC_PLAUSIBLE_DOMAIN: z.string().min(1).optional(),
    NEXT_PUBLIC_PLAUSIBLE_API_HOST: z.url().default('https://plausible.io'),
    // ─── VAPID (Web Push) ────────────────────────────────────
    VAPID_PUBLIC_KEY: z.string().min(1).optional(),
    VAPID_PRIVATE_KEY: z.string().min(1).optional(),
    VAPID_SUBJECT: z.string().default('mailto:contact@nimes-sud.catholique.fr'),
    // ─── Logtail / Better Stack (logs structurés) ────────────
    LOGTAIL_TOKEN: z.string().min(1).optional(),
    LOGTAIL_HOST: z.url().default('https://in.logs.betterstack.com'),
    // ─── Cron secret (expiration petites annonces, etc.) ─────
    CRON_SECRET: z
      .string()
      .min(32, 'CRON_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)')
      .optional(),
    // ─── Cron internal token (auth endpoints /api/cron/* et /api/push/send) ───
    CRON_INTERNAL_TOKEN: z
      .string()
      .min(32, 'CRON_INTERNAL_TOKEN doit contenir au moins 32 caractères (openssl rand -hex 32)')
      .optional(),
    // ─── Digest validation token (HMAC liens 1-click validate/cancel, story 5.9) ─
    DIGEST_VALIDATION_TOKEN_SECRET: z
      .string()
      .min(
        32,
        'DIGEST_VALIDATION_TOKEN_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)',
      )
      .default('dev-digest-validation-secret-change-me-in-production'),
    // ─── Cookie signing (story 6.4) — HMAC pour cookie aura_theme ──────────
    COOKIE_SIGNING_SECRET: z
      .string()
      .min(32, 'COOKIE_SIGNING_SECRET doit contenir au moins 32 caractères (openssl rand -hex 32)')
      .default('dev-cookie-signing-secret-change-me-in-production'),
    // ─── Désactiver l'envoi pilote en dev (DISABLE_PILOT_SEND=true) ─────────
    DISABLE_PILOT_SEND: z.string().optional(),
    // ─── Digest fan-out (story 5.10) ─ configurables selon le tier Resend ───
    RESEND_BATCH_SIZE: z.coerce.number().int().positive().default(50),
    RESEND_BATCH_PAUSE_MS: z.coerce.number().int().nonnegative().default(500),
    // ─── Meilisearch / Search (story 8.7) ─────────────────────
    MEILI_HOST: z.url().optional(),
    MEILI_SEARCH_KEY: z.string().min(1).optional(),
    MEILI_ADMIN_KEY: z.string().min(1).optional(),
    SEARCH_PROVIDER: z.enum(['meilisearch', 'postgres', 'noop']).default('noop'),
    // ─── Cloudflare CDN purge (story 8.3) ───────────────────────
    CLOUDFLARE_ZONE_ID: z.string().min(1).optional(),
    CLOUDFLARE_PURGE_TOKEN: z.string().min(1).optional(),
    // ─── WordPress Sync (story 8.4) ──────────────────────────────
    WP_BASE_URL: z
      .url('WP_BASE_URL doit être une URL valide (ex: https://nimes-catholique.fr/wp-json/wp/v2)')
      .optional(),
    WP_APP_USER: z.string().min(1).optional(),
    WP_APP_PASSWORD: z.string().min(1).optional(),
    WP_JWT_TOKEN: z.string().min(1).optional(),
    WP_BASIC_USER: z.string().min(1).optional(),
    WP_BASIC_PASSWORD: z.string().min(1).optional(),
    // ─── Campagnes donations sync (story 8.6) ────────────────────
    DIOCESE_CAMPAGNES_PROVIDER_MODE: z.enum(['api', 'scraping', 'noop']).default('noop'),
    DIOCESE_CAMPAGNES_API_URL: z
      .url('DIOCESE_CAMPAGNES_API_URL doit être une URL valide')
      .optional(),
    DIOCESE_CAMPAGNES_SCRAPING_URL: z
      .url('DIOCESE_CAMPAGNES_SCRAPING_URL doit être une URL valide')
      .optional(),
    // ─── Sentry (story 9.1) ─────────────────────────────────────
    SENTRY_ENABLED: z.coerce.boolean().default(false),
    SENTRY_DSN: z.url().optional(),
    SENTRY_ENVIRONMENT: z
      .enum(['development', 'test', 'preview', 'production'])
      .default('development'),
    SENTRY_RELEASE: z.string().optional(),
    SENTRY_AUTH_TOKEN: z.string().optional(),
    SENTRY_ORG: z.string().optional(),
    SENTRY_PROJECT: z.string().optional(),
    SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),
    SENTRY_PROFILES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0),
    SENTRY_REPLAYS_SESSION_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.01),
    SENTRY_REPLAYS_ERROR_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(1),
    // ─── Security / CSP (story 9.4) ──────────────────────────
    CSP_MODE: z.enum(['report-only', 'enforce']).default('report-only'),
    SSRF_ALLOWED_HOSTS: z
      .string()
      .min(1)
      .default(
        'api.aelf.org,nimes-catholique.fr,wp.nimes-catholique.fr,plausible.io,paroisse-nimes-sud-search.fly.dev',
      ),
    SLACK_SECURITY_WEBHOOK: z.url().optional(),
    NEXT_PUBLIC_CONSENT_BANNER_ENABLED: z.enum(['true', 'false']).default('false'),
    // Activation explicite de l'endpoint dev-only POST /api/dev/login-as-role.
    // Refusé dur en production via runtime check (cf. route handler).
    ENABLE_DEV_AUTH: z.coerce.boolean().default(false),
    // Sel pour hasher IP/UA dans les audit logs légaux (story 9.A).
    LEGAL_AUDIT_SALT: z.string().min(16).optional(),
    // ─── Backup / Restore (story 9.5) ─────────────────────────
    // URL Postgres dédiée au backup (Session Pooler IPv4) — peut différer de DATABASE_URL.
    DATABASE_URL_BACKUP: postgresUrl.optional(),
    // Token Bearer pour l'endpoint ACK interne backup.
    BACKUP_ACK_TOKEN: z.string().min(32).optional(),
    // Identifiant GPG (email) pour chiffrement des backups.
    GPG_RECIPIENT: z.email().optional(),
    // Clé publique GPG armored (pour chiffrement côté Workers).
    GPG_PUBLIC_KEY: z.string().min(1).optional(),
    // Client-exposed Sentry vars (NEXT_PUBLIC_)
    NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
    NEXT_PUBLIC_SENTRY_ENVIRONMENT: z
      .enum(['development', 'test', 'preview', 'production'])
      .default('development'),
    NEXT_PUBLIC_SENTRY_RELEASE: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.SENTRY_ENABLED) {
      if (!data.SENTRY_DSN) {
        ctx.addIssue({
          code: 'custom',
          message: 'SENTRY_DSN est requis quand SENTRY_ENABLED=true',
          path: ['SENTRY_DSN'],
        })
      }
      if (!data.NEXT_PUBLIC_SENTRY_DSN) {
        ctx.addIssue({
          code: 'custom',
          message: 'NEXT_PUBLIC_SENTRY_DSN est requis quand SENTRY_ENABLED=true',
          path: ['NEXT_PUBLIC_SENTRY_DSN'],
        })
      }
      if (data.SENTRY_ENVIRONMENT === 'production') {
        const prodSentryRequired = ['SENTRY_AUTH_TOKEN', 'SENTRY_ORG', 'SENTRY_PROJECT'] as const
        for (const key of prodSentryRequired) {
          if (!data[key]) {
            ctx.addIssue({
              code: 'custom',
              message: `${key} est requis quand SENTRY_ENABLED=true et SENTRY_ENVIRONMENT=production`,
              path: [key],
            })
          }
        }
      }
    }
  })

export type Env = z.infer<typeof envSchema>

let cached: Env | null = null

// Placeholder values used ONLY pendant `next build` quand DATABASE_URL/PAYLOAD_SECRET/
// NEXT_PUBLIC_SITE_URL ne sont pas fournis (cas typique : Cloudflare Workers Builds
// où le build env est distinct du runtime env). Les vraies valeurs viennent du runtime
// worker — ces placeholders ne servent qu'à faire passer la validation Zod pendant
// "Collecting page data" qui importe statiquement chaque route.
const BUILD_PLACEHOLDERS = {
  DATABASE_URL: 'postgresql://build:build@localhost:5432/build_placeholder',
  PAYLOAD_SECRET: '0'.repeat(32),
  NEXT_PUBLIC_SITE_URL: 'https://build-placeholder.workers.dev',
} as const

export function getEnv(): Env {
  if (cached) return cached
  let parsed = envSchema.safeParse(process.env)
  if (!parsed.success) {
    // Build-phase bypass : Workers Builds n'expose pas le runtime env au moment
    // du `next build`. Plutôt que de bloquer, on injecte des placeholders pour
    // satisfaire le schéma — le runtime utilisera les vraies valeurs.
    if (process.env.NEXT_PHASE === 'phase-production-build') {
      const withPlaceholders = { ...BUILD_PLACEHOLDERS, ...process.env }
      const retry = envSchema.safeParse(withPlaceholders)
      if (retry.success) {
        if (!process.env.SUPPRESS_ENV_WARNINGS) {
          const filled = (
            Object.keys(BUILD_PLACEHOLDERS) as (keyof typeof BUILD_PLACEHOLDERS)[]
          ).filter((k) => !process.env[k])
          if (filled.length > 0) {
            console.warn(
              `⚠️ Build phase: placeholders injectés pour ${filled.join(', ')} (vraies valeurs au runtime).`,
            )
          }
        }
        parsed = retry
      }
    }
  }
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(
      `❌ Variables d'environnement invalides ou manquantes :\n${issues}\n\n` +
        `Vérifiez votre fichier .env (cf. .env.example) ou la config de votre plateforme.`,
    )
  }
  // En production, certaines variables sont obligatoires
  if (parsed.data.NODE_ENV === 'production') {
    const prodRequired = [
      'RESEND_API_KEY',
      'VAPID_PUBLIC_KEY',
      'VAPID_PRIVATE_KEY',
    ] as const satisfies readonly (keyof typeof parsed.data)[]
    const missing = prodRequired.filter((k) => !parsed.data[k])
    if (missing.length > 0) {
      if (
        process.env.SKIP_ENV_VALIDATION === '1' ||
        process.env.SKIP_ENV_VALIDATION === 'true' ||
        process.env.CI ||
        // Pendant `next build` les API routes/RSC sont importées pour collecter
        // les métadonnées de page. À ce stade, les vars runtime ne sont pas
        // encore fournies par la plateforme (Cloudflare Pages les injecte à
        // l'exécution). On dégrade en warning pour ne pas bloquer la build.
        process.env.NEXT_PHASE === 'phase-production-build'
      ) {
        if (!process.env.SUPPRESS_ENV_WARNINGS) {
          console.warn(
            `⚠️ Warning: Variables requises en production manquantes (ignorées par SKIP_ENV_VALIDATION) : ${missing.join(', ')}`,
          )
          process.env.SUPPRESS_ENV_WARNINGS = '1' // Prevent log spam during build
        }
        // Pour éviter le crash/loop pendant la génération de page (Static Generation)
        missing.forEach((k) => {
          ;(parsed.data as Record<string, unknown>)[k] = ''
        })
      } else {
        throw new Error(
          `❌ Variables requises en production manquantes : ${missing.join(', ')}\n` +
            `Configurez ces variables dans Cloudflare Pages → Settings → Environment Variables.\n` +
            `(Ou ajoutez SKIP_ENV_VALIDATION=1 pour bypasser lors du build)`,
        )
      }
    }
  }

  cached = parsed.data
  return cached
}

export function requireEnv<K extends keyof Env>(key: K): NonNullable<Env[K]> {
  const value = getEnv()[key]
  if (value === undefined) {
    throw new Error(`Variable d'environnement requise manquante : ${key}`)
  }
  return value
}

/**
 * Résout l'URL + clé publique Supabase pour le client (browser ou server).
 * Accepte les nouveaux noms (sb_publishable_*) ET l'ancien format anon, et
 * tombe en fallback sur les jumeaux NEXT_PUBLIC_* pour le runtime browser.
 */
export function getSupabasePublicConfig(): { url: string; key: string } {
  const env = getEnv()
  const url = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL
  const key =
    env.SUPABASE_PUBLISHABLE_KEY ??
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    env.SUPABASE_ANON_KEY ??
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) {
    throw new Error(
      'Configuration Supabase manquante : définissez SUPABASE_URL + SUPABASE_PUBLISHABLE_KEY (ou anon key).',
    )
  }
  return { url, key }
}

/**
 * Clé secrète Supabase pour les opérations admin (server uniquement).
 * Throw explicitement si elle manque — n'utiliser que dans des modules
 * exécutés côté server (route handlers, server components, scripts).
 */
export function getSupabaseSecretKey(): string {
  const env = getEnv()
  const key = env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) {
    throw new Error('SUPABASE_SECRET_KEY manquante (ou SUPABASE_SERVICE_ROLE_KEY en fallback).')
  }
  return key
}
