import { getEnv } from '../../env'
import { logger } from '../../logger'
import type { CampagnesProvider } from './provider'
import { createApiProvider } from './api-provider'
import { createScrapingProvider } from './scraping-provider'
import { noopProvider } from './noop-provider'

export function getProvider(): CampagnesProvider {
  const env = getEnv()
  const mode = env.DIOCESE_CAMPAGNES_PROVIDER_MODE

  if (mode === 'noop') {
    logger.info({}, 'campagnes.provider.noop')
    return noopProvider
  }

  if (mode === 'api') {
    const provider = createApiProvider()
    if (provider) {
      logger.info({ mode: 'api' }, 'campagnes.provider.selected')
      return provider
    }
    logger.warn({}, 'campagnes.provider.api.missing-url')
    return noopProvider
  }

  // mode === 'scraping' (seul cas restant après l'enum Zod ['noop','api','scraping'])
  const provider = createScrapingProvider()
  if (provider) {
    logger.info({ mode: 'scraping' }, 'campagnes.provider.selected')
    return provider
  }
  logger.warn({}, 'campagnes.provider.scraping.missing-url')
  return noopProvider
}
