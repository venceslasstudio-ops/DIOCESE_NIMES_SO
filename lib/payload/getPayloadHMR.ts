import { getPayload as gp } from 'payload'
import config from '@/payload.config'
import type { Payload } from 'payload'

export const getPayload = async (): Promise<Payload> => {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL not set — Payload unavailable in this environment')
  }
  return gp({ config })
}
