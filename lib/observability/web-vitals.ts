import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals'

const SAMPLE_RATE_PROD = 0.1
const SAMPLE_RATE_PREVIEW = 1.0

function getSampleRate(): number {
  if (typeof window === 'undefined') return 0
  const hostname = window.location.hostname
  const isPreview =
    hostname === 'localhost' || hostname.includes('preview') || hostname.includes('127.0.0.1')
  return isPreview ? SAMPLE_RATE_PREVIEW : SAMPLE_RATE_PROD
}

function shouldSample(): boolean {
  return Math.random() < getSampleRate()
}

function sendToPlausible(metric: Metric) {
  const plausible = (window as unknown as Record<string, unknown>).plausible as
    | ((event: string, opts?: { props?: Record<string, unknown> }) => void)
    | undefined
  if (typeof plausible !== 'function') return

  plausible('web-vitals', {
    props: {
      metric: metric.name,
      value: Math.round(metric.value),
      page: window.location.pathname,
    },
  })
}

async function sendToSentry(metric: Metric) {
  try {
    const mod = await import('@sentry/nextjs').catch(() => null)
    const sentry =
      mod ?? (window as { Sentry?: { captureMessage?: (...args: unknown[]) => void } }).Sentry
    if (!sentry?.captureMessage) return

    sentry.captureMessage('web-vitals', {
      level: 'info',
      extra: {
        metric: metric.name,
        value: metric.value,
        page: window.location.pathname,
      },
    })
  } catch {
    // Graceful no-op if Sentry is not configured
  }
}

function handleMetric(metric: Metric) {
  if (!shouldSample()) return
  sendToPlausible(metric)
  sendToSentry(metric).catch(() => {
    // ignore async errors
  })
}

export function reportWebVitals() {
  if (typeof window === 'undefined') return
  onLCP(handleMetric)
  onINP(handleMetric)
  onCLS(handleMetric)
  onFCP(handleMetric)
  onTTFB(handleMetric)
}
