import pino from 'pino'

/**
 * Logger structuré pour l'app paroissien. En dev = pretty, en prod = JSON.
 * Note: Cloudflare Workers n'a pas de filesystem — on log juste sur stdout.
 */
export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
})
