/**
 * Cloudflare Worker — Cron triggers du projet Nîmes Sud-Ouest.
 *
 * Stratégie : ce worker est un **déclencheur planifié**. Il ne contient pas de
 * logique métier. Chaque cron POSTe vers un endpoint /api/cron/* du site
 * principal, qui fait le vrai travail (et où vit le code applicatif).
 *
 * Avantages :
 *   - Une seule base de code applicative (Next.js + Payload)
 *   - Pas de duplication de credentials DB / Supabase dans ce worker
 *   - Endpoint Next.js peut être testé facilement (curl)
 *
 * Sécurité : le header `Authorization: Bearer ${CRON_INTERNAL_TOKEN}` permet
 * aux endpoints `/api/cron/*` de rejeter les appels externes.
 *
 * Stories qui implémenteront les endpoints concrets : 3.1, 5.2, 5.9, 5.10.
 * Pour la story 1.13, ce fichier reste un stub fonctionnel mais inerte
 * tant que les routes Next.js n'existent pas (les calls retournent 404,
 * c'est attendu et OK).
 */

export interface Env {
  SITE_URL: string
  CRON_INTERNAL_TOKEN: string
}

interface CronJob {
  cron: string
  endpoint: string
  description: string
}

const JOBS: ReadonlyArray<CronJob> = [
  {
    cron: '*/5 * * * *',
    endpoint: '/api/cron/publish-scheduled',
    description:
      'Every 5 min — publication des annonces/événements programmés (refonte contributeur 2026-06)',
  },
  {
    cron: '*/5 * * * *',
    endpoint: '/api/cron/warm',
    description:
      'Every 5 min — réchauffe la fonction serverless (init Payload + pool DB) pour éviter le cold-start ~5s du premier visiteur',
  },
  {
    cron: '*/10 * * * *',
    endpoint: '/api/cron/generate-homelie-audio',
    description:
      'Every 10 min — synthèse vocale des homélies en attente (texte→TTS, refonte contributeur 2026-06)',
  },
  {
    cron: '0 6 * * *',
    endpoint: '/api/cron/aelf-prefetch',
    description: 'Daily 06:00 — prefetch AELF lectures du lendemain (story 3.1)',
  },
  {
    cron: '0 3 * * *',
    endpoint: '/api/cron/push-cleanup',
    description: 'Daily 03:00 — cleanup dead push subscriptions (story 5.2)',
  },
  {
    cron: '0 4 * * *',
    endpoint: '/api/cron/notifications-cleanup',
    description: 'Daily 04:00 — purge notifications (read >30j, unread >90j) (story 5.3 / 5-A)',
  },
  {
    cron: '0 9 * * *',
    endpoint: '/api/cron/event-reminders',
    description: 'Daily 09:00 — push rappels événements J-7 / J-1 (story 5.8 / 5-A)',
  },
  {
    cron: '0 18 * * 3',
    endpoint: '/api/cron/newsletter-compose',
    description: 'Wednesday 18:00 — compose newsletter digest pilote (story 5.9)',
  },
  {
    cron: '0 21 * * 3',
    endpoint: '/api/cron/newsletter-send',
    description: 'Wednesday 21:00 — envoi newsletter final (story 5.10)',
  },
  {
    cron: '0 3 * * *',
    endpoint: '/api/cron/account-deletion-execute',
    description: 'Daily 03:00 — exécution suppression comptes confirmés J+30 (story 6.7)',
  },
  {
    cron: '0 4 * * *',
    endpoint: '/api/cron/account-deletion-expire-pending',
    description: 'Daily 04:00 — expiration demandes suppression non-confirmées (story 6.7)',
  },
  {
    cron: '30 4 * * *',
    endpoint: '/api/cron/calendar-tokens-cleanup',
    description:
      'Daily 04:30 — cleanup tokens révoqués >30j + rotation forcée >1an inactif (story 6.5)',
  },
  {
    cron: '0 5 * * 1',
    endpoint: '/api/cron/medias-cleanup',
    description: 'Monday 05:00 — garbage collection avatars Supabase Storage orphelins (story 6.1)',
  },
]

export default {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    // Plusieurs jobs peuvent partager la même expression cron (ex : 0 3 * * * →
    // push-cleanup + account-deletion-execute). On exécute TOUS ceux qui matchent.
    const jobs = JOBS.filter((j) => j.cron === event.cron)
    if (jobs.length === 0) {
      console.warn(`Cron déclenché sans job correspondant : ${event.cron}`)
      return
    }

    for (const job of jobs) {
      console.log(`▶︎ ${job.description}`)

      const url = new URL(job.endpoint, env.SITE_URL).toString()
      const promise = fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.CRON_INTERNAL_TOKEN}`,
          'Content-Type': 'application/json',
          'X-Cron-Source': 'cloudflare-worker',
        },
        body: JSON.stringify({ cron: event.cron, scheduledTime: event.scheduledTime }),
      })
        .then(async (res) => {
          const body = await res.text()
          if (!res.ok) {
            console.error(`Cron ${job.endpoint} a échoué : ${res.status} ${body.slice(0, 500)}`)
          } else {
            console.log(`✓ Cron ${job.endpoint} ok (${res.status})`)
          }
        })
        .catch((err: unknown) => {
          console.error(`Cron ${job.endpoint} fetch error:`, err)
        })

      ctx.waitUntil(promise)
    }
  },
}

// Types ambient minimaux — `wrangler types` les régénère automatiquement
// à partir de wrangler.toml dès que le projet est déployé.
interface ScheduledEvent {
  cron: string
  scheduledTime: number
  type: 'scheduled'
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void
  passThroughOnException(): void
}
