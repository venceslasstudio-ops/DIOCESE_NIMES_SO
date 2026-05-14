/**
 * Seed annonces NDE — parse frontmatter Markdown + conversion Lexical.
 */
import { readFileSync, readdirSync } from 'fs'
import { resolve } from 'path'
import type { BasePayload } from 'payload'
import matter from 'gray-matter'
import { loadYaml } from '../lib/yaml-loader'
import { upsertBySlug, resolveParoisseId } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface AnnonceFrontmatter {
  titre: string
  dateDebut?: string
  dateExpiration?: string
  categorie?: string
  paroisseSlug?: string
  auteur?: string
  image?: string
  extrait?: string
}

export async function seedAnnonces(payload: BasePayload, force = false) {
  const dir = 'docs/seed-data/nde/annonces'
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  const files = readdirSync(dir).filter((f) => f.endsWith('.md'))
  const results = []

  for (const file of files) {
    const raw = readFileSync(resolve(dir, file), 'utf8')
    const parsed = matter(raw)
    const fm = parsed.data as AnnonceFrontmatter
    const slug = file.replace(/\.md$/, '')

    const lexical = markdownToLexical(parsed.content || '')

    const r = await upsertBySlug(
      payload,
      'annonces',
      slug,
      {
        titre: fm.titre,
        contenu: lexical,
        extrait: fm.extrait,
        paroisse: paroisseId,
        categorie: (fm.categorie ?? 'annonce') as never,
        statut: 'published' as never,
        publishedAt: fm.dateDebut ?? new Date().toISOString(),
        dateExpiration: fm.dateExpiration,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] annonces : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
