import pino from 'pino'

export const logger = pino({ level: 'silent' })
export function getLogger(): pino.Logger {
  return logger
}
