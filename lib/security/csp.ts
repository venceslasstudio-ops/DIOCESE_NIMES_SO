import { getEnv } from '@/lib/env'

// Clerk (auth) : JS/API du Frontend API (*.clerk.accounts.dev en dev, domaine
// custom en prod), CDN clerk.com, et CAPTCHA Cloudflare Turnstile.
const CLERK_SCRIPT = [
  'https://*.clerk.accounts.dev',
  'https://*.clerk.com',
  'https://challenges.cloudflare.com',
]
const CLERK_CONNECT = [
  'https://*.clerk.accounts.dev',
  'https://*.clerk.com',
  'https://clerk-telemetry.com',
]

const SCRIPT_HOSTS = [
  'https://plausible.io',
  'https://browser.sentry-cdn.com',
  'https://*.ingest.sentry.io',
  ...CLERK_SCRIPT,
]

const CONNECT_HOSTS = [
  'https://*.supabase.co',
  'wss://*.supabase.co',
  'https://plausible.io',
  'https://*.ingest.sentry.io',
  'https://api.aelf.org',
  'https://paroisse-nimes-sud-search.fly.dev',
  ...CLERK_CONNECT,
]

const IMG_HOSTS = ['https://*.supabase.co', 'https://plausible.io', 'https://img.clerk.com']

const FRAME_HOSTS = ['https://challenges.cloudflare.com', 'https://*.clerk.accounts.dev']

const MEDIA_HOSTS = ['https://*.supabase.co']

export function generateNonce(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export function buildCspPolicy(opts: { nonce: string; mode: 'report-only' | 'enforce' }) {
  const { nonce, mode } = opts
  const isDev = process.env.NODE_ENV !== 'production'
  // Next.js dev mode uses eval() for HMR/Webpack; only enable in dev.
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'unsafe-eval' 'strict-dynamic' ${SCRIPT_HOSTS.join(' ')}`
    : `'self' 'nonce-${nonce}' 'strict-dynamic' ${SCRIPT_HOSTS.join(' ')}`

  const directives: [string, string][] = [
    ['default-src', "'self'"],
    ['script-src', scriptSrc],
    ['style-src', "'self' 'unsafe-inline'"],
    ['img-src', `'self' data: blob: ${IMG_HOSTS.join(' ')}`],
    ['font-src', "'self' data:"],
    ['connect-src', `'self' ${CONNECT_HOSTS.join(' ')}`],
    ['media-src', `'self' ${MEDIA_HOSTS.join(' ')}`],
    ['worker-src', "'self' blob:"],
    ['frame-src', `'self' ${FRAME_HOSTS.join(' ')}`],
    ['manifest-src', "'self'"],
    ['frame-ancestors', "'none'"],
    ['form-action', "'self'"],
    ['base-uri', "'self'"],
    ['object-src', "'none'"],
    // upgrade-insecure-requests est ignoré en report-only par les navigateurs
    // → on le pose uniquement en mode enforce pour éviter le warning console.
    ...(mode === 'enforce' ? [['upgrade-insecure-requests', ''] as [string, string]] : []),
    ['report-to', 'csp-endpoint'],
    ['report-uri', '/api/csp-report'],
  ]
  const policy = directives.map(([k, v]) => (v ? `${k} ${v}` : k)).join('; ')
  return {
    headerName:
      opts.mode === 'enforce' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only',
    value: policy,
  }
}

export function getCspMode(): 'report-only' | 'enforce' {
  const env = getEnv()
  return env.CSP_MODE
}
