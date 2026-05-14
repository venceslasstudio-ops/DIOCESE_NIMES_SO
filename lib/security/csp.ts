import { getEnv } from '@/lib/env'

const SCRIPT_HOSTS = [
  'https://plausible.io',
  'https://browser.sentry-cdn.com',
  'https://*.ingest.sentry.io',
]

const CONNECT_HOSTS = [
  'https://*.supabase.co',
  'wss://*.supabase.co',
  'https://plausible.io',
  'https://*.ingest.sentry.io',
  'https://api.aelf.org',
  'https://paroisse-nimes-sud-search.fly.dev',
]

const IMG_HOSTS = ['https://*.supabase.co', 'https://plausible.io']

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
  const { nonce } = opts
  const directives: [string, string][] = [
    ['default-src', "'self'"],
    ['script-src', `'self' 'nonce-${nonce}' 'strict-dynamic' ${SCRIPT_HOSTS.join(' ')}`],
    ['style-src', "'self' 'unsafe-inline'"],
    ['img-src', `'self' data: blob: ${IMG_HOSTS.join(' ')}`],
    ['font-src', "'self' data:"],
    ['connect-src', `'self' ${CONNECT_HOSTS.join(' ')}`],
    ['media-src', `'self' ${MEDIA_HOSTS.join(' ')}`],
    ['worker-src', "'self'"],
    ['manifest-src', "'self'"],
    ['frame-ancestors', "'none'"],
    ['form-action', "'self'"],
    ['base-uri', "'self'"],
    ['object-src', "'none'"],
    ['upgrade-insecure-requests', ''],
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
