// Cloudflare Pages Function — déclenché par le Cron Trigger
// Ne PAS importer de modules Next.js ici (hors du bundle Next.js)

/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unnecessary-condition, @typescript-eslint/restrict-template-expressions */
export const onScheduled = async (_event: any, env: any, _ctx: any) => {
  const cronSecret = env.CRON_SECRET as string
  const baseUrl = (env.NEXT_PUBLIC_SITE_URL as string) ?? 'https://nimes-sud.catholique.fr'

  const response = await fetch(`${baseUrl}/api/crons/expire-petites-annonces`, {
    headers: { Authorization: `Bearer ${cronSecret}` },
  })

  if (!response.ok) {
    console.error(`Cron expire-petites-annonces failed: ${response.status}`)
  }
}
