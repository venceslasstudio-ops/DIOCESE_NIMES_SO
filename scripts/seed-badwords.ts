import { getPayload } from 'payload'

import config from '../payload.config'
import { getEnv } from '../lib/env'

async function seedBadwords() {
  const _env = getEnv()
  const payload = await getPayload({ config })

  let seedWords: string[] = []
  if (process.env.BADWORDS_SEED) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      seedWords = JSON.parse(process.env.BADWORDS_SEED)
      if (!Array.isArray(seedWords)) {
        throw new Error('BADWORDS_SEED must be a JSON array of strings')
      }
    } catch (e) {
      console.error('Failed to parse BADWORDS_SEED:', e)
      process.exit(1)
    }
  }

  if (seedWords.length === 0) {
    console.log('No BADWORDS_SEED provided. Will seed empty list.')
  }

  await payload.updateGlobal({
    slug: 'bad-word-list',
    data: {
      actif: true,
      mots: seedWords.map((word) => ({ mot: word })),
    },
  })

  console.log(`Seeded bad-word-list with ${String(seedWords.length)} words.`)
  process.exit(0)
}

seedBadwords().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
