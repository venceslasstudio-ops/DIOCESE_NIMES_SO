/**
 * Script : seed des globals légaux avec les templates v1.0.0.
 * Usage : `npx tsx scripts/legal/seed-globals.ts`
 *
 * Lit les templates Markdown dans docs/legal/templates/ et les insère
 * dans les Payload Globals : mentions-legales, cgu, confidentialite.
 * Ne modifie pas un global qui contient déjà du contenu.
 */

import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'

import config from '../../payload.config'

const TEMPLATES_DIR = path.resolve(process.cwd(), 'docs/legal/templates')

const SLUGS: Record<string, string> = {
  'mentions-legales-v1.md': 'mentions-legales',
  'cgu-v1.md': 'cgu',
  'confidentialite-v1.md': 'confidentialite',
}

async function seed() {
  const payload = await getPayload({ config })

  // Trouve un admin système pour la publication initiale
  let systemUserId: number | undefined
  try {
    const { docs } = await payload.find({
      collection: 'utilisateurs',
      where: { role: { equals: 'super-admin' } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (docs[0]) {
      systemUserId = (docs[0] as unknown as { id: number }).id
    }
  } catch {
    /* ignore */
  }

  for (const [filename, slug] of Object.entries(SLUGS)) {
    const filePath = path.join(TEMPLATES_DIR, filename)
    if (!fs.existsSync(filePath)) {
      console.warn(`Template manquant : ${filePath}`)
      continue
    }

    // Vérifie si le global existe déjà avec du contenu
    const existing = await payload.findGlobal({ slug: slug as any }).catch(() => null)
    const hasContent =
      existing && (existing as Record<string, unknown>).contenu
        ? Object.keys((existing as Record<string, unknown>).contenu as Record<string, unknown>)
            .length > 0
        : false

    if (hasContent) {
      console.log(`Global ${slug} déjà initialisé — skip.`)
      continue
    }

    const raw = fs.readFileSync(filePath, 'utf-8')

    // Conversion simple markdown → Lexical JSON
    // Pour un rendu correct, le contenu doit être enrichi via l'admin UI Payload.
    // On stocke le markdown brut dans un paragraphe unique.
    const lexicalContent = {
      root: {
        type: 'root',
        format: '',
        indent: 0,
        version: 1,
        children: raw.split('\n\n').map((paragraph) => ({
          type: 'paragraph',
          format: '',
          indent: 0,
          version: 1,
          children: [{ type: 'text', text: paragraph, version: 1 }],
        })),
      },
    }

    await payload.updateGlobal({
      slug: slug as any,
      data: {
        version: '1.0.0',
        entreeEnVigueur: new Date().toISOString(),
        contenu: lexicalContent,
        notesDeVersion: 'Version initiale (seed)',
        dernierePublicationParId: systemUserId ?? undefined,
      },
    })

    console.log(`Global ${slug} initialisé avec ${filename}`)
  }

  // Initialisation du LegalRevocationFlag s'il n'existe pas
  const flag = await payload.findGlobal({ slug: 'legal-revocation-flag' as any }).catch(() => null)
  if (!flag) {
    await payload.updateGlobal({
      slug: 'legal-revocation-flag' as any,
      data: {
        pendingBroadcast: false,
        broadcastCompleted: false,
        affectedDocs: [],
      },
    })
    console.log('Global legal-revocation-flag initialisé.')
  }

  process.exit(0)
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
