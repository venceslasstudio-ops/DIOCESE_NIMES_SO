import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'
import configPromise from '../payload.config'

async function seedHomelies() {
  const payload = await getPayload({ config: configPromise })
  console.log('Seeding Homélies de démo…')

  const parishSlugs = ['notre-dame-des-enfants', 'saint-pierre', 'bethleem']
  const parishIds: Record<string, string | number> = {}
  for (const slug of parishSlugs) {
    const result = await payload.find({
      collection: 'paroisses',
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (result.docs[0]) parishIds[slug] = result.docs[0].id
  }

  const audioPath = path.resolve(process.cwd(), 'scripts/seed/assets/silence.mp3')
  const audioBuffer = await readFile(audioPath)

  async function ensureSilenceMedia(): Promise<string | number> {
    const filename = 'silence-seed.mp3'
    const existing = await payload.find({
      collection: 'medias',
      where: { filename: { equals: filename } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) return existing.docs[0].id
    const created = await payload.create({
      collection: 'medias',

      data: { alt: 'Silence (placeholder audio)' } as any,
      file: {
        data: audioBuffer,
        name: filename,
        mimetype: 'audio/mpeg',
        size: audioBuffer.byteLength,
      },
      overrideAccess: true,
    })
    return created.id
  }

  const audioId = await ensureSilenceMedia()

  const homeliesData = [
    {
      titre: 'Sur la vigne et les sarments',
      pretre: 'Père Jean-Marie',
      paroisse: parishIds['notre-dame-des-enfants'],
      date: new Date('2026-04-26').toISOString(),
      audio: audioId,
    },
    {
      titre: 'La parabole du semeur',
      pretre: 'Père François',
      paroisse: parishIds['saint-pierre'],
      date: new Date('2026-04-19').toISOString(),
      audio: audioId,
    },
    {
      titre: "L'appel de Pierre et André",
      pretre: 'Père Olivier',
      paroisse: parishIds.bethleem,
      date: new Date('2026-04-12').toISOString(),
      audio: audioId,
    },
  ]

  for (const data of homeliesData) {
    if (!data.paroisse) {
      console.warn(`Skip "${data.titre}" — paroisse introuvable.`)
      continue
    }
    const existing = await payload.find({
      collection: 'homelies',
      where: { titre: { equals: data.titre } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.docs[0]) {
      console.log(`Skip "${data.titre}" — déjà présent.`)
      continue
    }
    try {
      await payload.create({
        collection: 'homelies',

        data: data as any,
        overrideAccess: true,
      })
      console.log(`Created homélie: ${data.titre}`)
    } catch (error) {
      console.error(`Failed to create homélie ${data.titre}:`, error)
    }
  }

  console.log('Seeding homélies completed.')
  process.exit(0)
}

seedHomelies().catch((error: unknown) => {
  console.error(error)
  process.exit(1)
})
