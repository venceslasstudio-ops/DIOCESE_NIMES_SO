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
  }

  const route = routes[cron]
  if (!route) {
    console.error(`Cron pattern inconnu : ${cron}`)
    return
  }

  const response = await fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cronInternalToken}` },
  })
  if (!response.ok) {
    console.error(`Cron ${route} failed: ${response.status}`)
  }
}
