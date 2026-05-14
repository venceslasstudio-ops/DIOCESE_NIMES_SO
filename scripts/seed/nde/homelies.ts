/**
 * Seed homélies NDE — Markdown frontmatter + audio upload optionnel.
 */
import { readFileSync, readdirSync } from 'fs'
import { resolve } from 'path'
import type { BasePayload } from 'payload'
import matter from 'gray-matter'
import { upsertBySlug, resolveParoisseId } from '../lib/upsert'
import { markdownToLexical } from '../lib/lexical-from-markdown'

interface HomelieFrontmatter {
  titre: string
  dateHomelie: string
  auteur: string
  audioUrl?: string
  dureeMinutes?: number
  image?: string
  paroisseSlug?: string
}

export async function seedHomelies(payload: BasePayload, force = false) {
  const dir = 'docs/seed-data/nde/homelies'
  const paroisseId = await resolveParoisseId(payload, 'notre-dame-des-enfants')
  if (!paroisseId) throw new Error('Paroisse NDE non trouvée')

  // Si le dossier n'existe pas ou est vide, on skip silencieusement
  let files: string[] = []
  try {
    files = readdirSync(dir).filter((f) => f.endsWith('.md'))
  } catch {
    payload.logger.info('[seed] homelies : aucun fichier trouvé, skip')
    return []
  }

  const results = []
  for (const file of files) {
    const raw = readFileSync(resolve(dir, file), 'utf8')
    const parsed = matter(raw)
    const fm = parsed.data as HomelieFrontmatter
    const slug = file.replace(/\.md$/, '')

    const lexical = markdownToLexical(parsed.content || '')

    const r = await upsertBySlug(
      payload,
      'homelies',
      slug,
      {
        titre: fm.titre,
        pretre: fm.auteur,
        date: fm.dateHomelie,
        paroisse: paroisseId,
        transcript: lexical,
        audioDisponible: !!fm.audioUrl,
      },
      force,
    )
    results.push(r)
  }

  payload.logger.info(
    `[seed] homelies : ${results.filter((r) => r.operation === 'created').length} créés`,
  )
  return results
}
