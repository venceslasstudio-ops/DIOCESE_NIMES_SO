import { getPayload as gp } from 'payload'
import config from '@/payload.config'
import type { Payload } from 'payload'

export const getPayload = async (): Promise<Payload> => gp({ config })
