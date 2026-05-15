import { Logtail } from '@logtail/node'
import pino from 'pino'
import { getEnv } from '@/lib/env'

export interface LoggerContext {
  requestId: string
  userId?: string
  paroisse?: string
  route?: string
  [key: string]: unknown
}

// Mapping pino level numbers → Logtail level strings
const PINO_TO_LOGTAIL: Record<number, 'debug' | 'info' | 'warn' | 'error'> = {
  10: 'debug',
  20: 'debug',
  30: 'info',
  40: 'warn',
  50: 'error',
  60: 'error',
}

function createBaseLogger(): pino.Logger {
  const env = getEnv()
  const isDev = env.NODE_ENV === 'development'

  if (isDev) {
    // pino-pretty via transport worker — acceptable uniquement en Node.js local
    return pino({
      level: 'trace',
      transport: {
        target: 'pino-pretty',
        options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
      },
    })
  }

  // Production : pas de pino.transport() — worker_threads absent sur CF Workers
  // (nodejs_compat ne polyfille pas worker_threads, cf. wrangler.toml).
  // Les logs JSON stdout sont capturés par Cloudflare Pages Logs.
  const options: pino.LoggerOptions = {
    level: 'info',
    redact: {
      paths: ['*.password', '*.token', '*.secret', '*.authorization', 'email', '*.email'],
      censor: '[REDACTED]',
    },
  }

  if (!env.LOGTAIL_TOKEN) {
    // Pas de token : stdout JSON uniquement (CF Pages les capture)
    return pino(options)
  }

  // Destination personnalisée : stdout JSON + envoi Logtail via @logtail/node (fetch natif CF)
  // Utilise pino.destination() + write intercepté — évite `stream.Writable` absent en edge runtime.
  const logtail = new Logtail(env.LOGTAIL_TOKEN, { endpoint: env.LOGTAIL_HOST })

  const dest = pino.destination({ dest: 1, sync: false })
  const origWrite = dest.write.bind(dest)

  dest.write = (chunk: string) => {
    const line = typeof chunk === 'string' ? chunk.trim() : String(chunk).trim()
    if (line) {
      try {
        const obj = JSON.parse(line) as Record<string, unknown>
        const level = PINO_TO_LOGTAIL[Number(obj.level)] ?? 'info'
        const msgValue = obj.msg
        let msg: string
        if (typeof msgValue === 'string') {
          msg = msgValue
        } else if (typeof msgValue === 'object' && msgValue !== null) {
          msg = JSON.stringify(msgValue)
        } else {
          // eslint-disable-next-line @typescript-eslint/no-base-to-string
          msg = String(msgValue ?? '')
        }
        void logtail.log(msg, level, obj).catch(() => {
          // Échec Logtail silencieux — le log est déjà sur stdout
        })
      } catch {
        // Chunk non-JSON (rare) — ignoré
      }
    }
    return origWrite(chunk)
  }

  return pino(options, dest)
}

const baseLogger = createBaseLogger()

export function getLogger(context: LoggerContext): pino.Logger {
  return baseLogger.child(context)
}

export { baseLogger as logger }
