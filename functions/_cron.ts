// Cloudflare Pages Function — déclenché par le Cron Trigger
// Ne PAS importer de modules Next.js ici (hors du bundle Next.js)

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unnecessary-condition */
export const onScheduled = async (event: any, env: any, _ctx: any) => {
  const cronInternalToken = env.CRON_INTERNAL_TOKEN as string
  const baseUrl = (env.NEXT_PUBLIC_SITE_URL as string) ?? 'https://nimes-sud.catholique.fr'
  const cron = event.cron as string

  // Route selon le pattern exact du cron trigger
  const routes: Record<string, string> = {
    '*/5 * * * *': '/api/cron/search-health',
    '0 2 * * *': '/api/cron/search-backup',
    '0 9 * * *': '/api/cron/legal-broadcast',
  }

  const route = routes[cron]
  if (!route) {
    console.error(`Cron pattern inconnu : ${cron}`)
    return
  }

  try {
    const response = await fetch(`${baseUrl}${route}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cronInternalToken}` },
    })
    if (!response.ok) {
      console.error(`Cron ${route} failed: ${response.status}`)
    }
  } catch (err) {
    // Log structuré pour rétrocompatibilité ; Sentry capture côté route Next.js
    // si le cron appelle /api/cron/* (qui a son propre try/catch Sentry).
    // Ici on capture les erreurs réseau / runtime du worker lui-même.
    console.error(`Cron ${route} error:`, err)
    // Sentry n'est pas initialisé dans ce contexte Cloudflare Worker pur
    // (hors Next.js). On laisse le log CF comme source de vérité.
    throw err
  }
}
