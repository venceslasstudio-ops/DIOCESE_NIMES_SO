/**
 * tracesSampler dynamique :
 * - 100 % pour les transactions taggées `critical`
 *   (push, missions, dons, ICS export, auth login)
 * - 10 % pour tout le reste en production
 * - 100 % en preview / dev
 *
 * Note : on lit `SENTRY_ENVIRONMENT` directement plutôt que via `getEnv()`
 * car (a) la valeur est déjà validée par Zod au démarrage, (b) le sampler
 * doit rester pur/instantané dans les hot-paths Sentry, (c) le test
 * `sampler.test.ts` mute `process.env` entre cas, ce qu'une lecture
 * cachée via `getEnv()` ne refléterait pas.
 */
export function tracesSampler(ctx: { attributes?: Record<string, unknown>; op?: string }): number {
  const env = process.env.SENTRY_ENVIRONMENT ?? 'development'

  if (env === 'development' || env === 'test') {
    return 0
  }

  if (ctx.attributes?.critical === true) {
    return 1.0
  }

  const op = ctx.op ?? ''
  const criticalOps = [
    'push.subscription',
    'mission.take',
    'calendar.ics.render',
    'donation.checkout',
    'auth.login',
    'auth.signup',
  ]
  if (criticalOps.includes(op)) {
    return 1.0
  }

  if (env === 'preview') {
    return 1.0
  }

  return 0.1
}
