import { getEnv } from '@/lib/env'

const PRIVATE_RANGES = [
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^127\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
]

export class SafeFetchError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SafeFetchError'
  }
}

function isPrivateIP(hostname: string): boolean {
  return PRIVATE_RANGES.some((re) => re.test(hostname))
}

function isAllowedHost(hostname: string, allowed: readonly string[]): boolean {
  return allowed.some((h) => hostname === h || hostname.endsWith(`.${h}`))
}

export function getAllowedHosts(): string[] {
  return getEnv()
    .SSRF_ALLOWED_HOSTS.split(',')
    .map((h) => h.trim())
}

export async function safeFetch(url: string, init?: RequestInit) {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new SafeFetchError(`safeFetch: URL invalide: ${url}`)
  }

  const allowed = getAllowedHosts()

  if (!isAllowedHost(parsed.hostname, allowed)) {
    throw new SafeFetchError(`safeFetch: host non allowlisté: ${parsed.hostname}`)
  }

  if (isPrivateIP(parsed.hostname)) {
    throw new SafeFetchError(`safeFetch: IP privée bloquée: ${parsed.hostname}`)
  }

  // Bloque les schémas dangereux
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new SafeFetchError(`safeFetch: protocole interdit: ${parsed.protocol}`)
  }

  return fetch(url, init)
}
