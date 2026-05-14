import * as Sentry from '@sentry/nextjs'
import { getEnv } from '@/lib/env'
import { scrubEvent, scrubBreadcrumb } from '@/lib/sentry/scrub'
import { tracesSampler } from '@/lib/sentry/sampler'

const env = getEnv()

if (env.SENTRY_DSN && env.SENTRY_ENABLED) {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT,
    release: env.SENTRY_RELEASE,
    tracesSampleRate: env.SENTRY_TRACES_SAMPLE_RATE,
    profilesSampleRate: env.SENTRY_PROFILES_SAMPLE_RATE,
    tracesSampler,
    // @ts-expect-error — Sentry SDK v8 type mismatch between Event and ErrorEvent
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  })
}
