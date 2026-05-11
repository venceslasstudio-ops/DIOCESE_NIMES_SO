/**
 * Script de génération des images d'avatars saints.
 *
 * Prend les entrées du catalogue et génère des images placeholder
 * WebP 256×256 et 512×512 (@2x) via sharp.
 *
 * Usage : npx tsx scripts/avatars/optimize-saints.ts
 *
 * Pour une image réelle : placer un PNG/JPG haute résolution dans
 * _inbox/saints/{slug}.png et le script l'utilisera.
 */

import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { SAINTS_CATALOG } from '../../lib/avatars/saints-catalog'

const OUT_DIR = path.resolve(process.cwd(), 'public/avatars/saints')
const INBOX_DIR = path.resolve(process.cwd(), '_inbox/saints')

const CATEGORY_COLORS: Record<string, string> = {
  'vierge-marie': '#C9A96E',
  apotre: '#7A9E7E',
  martyr: '#B85C5C',
  'religieux-religieuse': '#6B7F9E',
  'pretre-eveque-pape': '#8B6F9E',
  'epoux-laic': '#9E8B6F',
  jeune: '#6E9EC9',
  missionnaire: '#C96E8B',
  'mystique-docteur': '#9E7A6B',
  'paroissial-local': '#5C8A8A',
}

function getInitialsForSlug(slug: string): string {
  const parts = slug.split('-')
  // Skip prefixes like saint-, sainte-, bienheureux-, notre-dame-
  const skip = new Set([
    'saint',
    'sainte',
    'bienheureux',
    'notre',
    'dame',
    'de',
    'la',
    'du',
    'des',
    'l',
    'd',
    'darles',
  ])
  const meaningful = parts.filter((p) => !skip.has(p))
  const first = meaningful[0]
  const second = meaningful[1]
  if (first && second) {
    const a = first.charAt(0)
    const b = second.charAt(0)
    return (a + b).toUpperCase()
  }
  if (first && first.length >= 2) {
    return first.slice(0, 2).toUpperCase()
  }
  return first ? first.charAt(0).toUpperCase() : '??'
}

async function generatePlaceholder(slug: string, categorie: string, size: number): Promise<Buffer> {
  const bg = CATEGORY_COLORS[categorie] ?? '#6B7F9E'
  const initials = getInitialsForSlug(slug)

  const w = String(size)
  const fontSize = String(Math.floor(size * 0.35))
  const svg = `
    <svg width="${w}" height="${w}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${bg}"/>
      <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
        font-family="system-ui, sans-serif" font-weight="600" font-size="${fontSize}"
        fill="rgba(255,255,255,0.9)">
        ${initials}
      </text>
    </svg>
  `

  return sharp(Buffer.from(svg)).webp({ quality: 85 }).toBuffer()
}

async function processSaint(saint: (typeof SAINTS_CATALOG)[number]): Promise<void> {
  const slug = saint.slug
  const outPath1x = path.join(OUT_DIR, `${slug}.webp`)
  const outPath2x = path.join(OUT_DIR, `${slug}@2x.webp`)

  // Check inbox for real image
  const inboxPng = path.join(INBOX_DIR, `${slug}.png`)
  const inboxJpg = path.join(INBOX_DIR, `${slug}.jpg`)
  const inboxJpeg = path.join(INBOX_DIR, `${slug}.jpeg`)
  const inboxPath = [inboxPng, inboxJpg, inboxJpeg].find((p) => fs.existsSync(p))

  if (inboxPath) {
    console.log(`  [source] ${slug}: ${inboxPath}`)
    await sharp(inboxPath)
      .resize(256, 256, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toFile(outPath1x)
    await sharp(inboxPath)
      .resize(512, 512, { fit: 'cover', position: 'center' })
      .webp({ quality: 85 })
      .toFile(outPath2x)
    return
  }

  // Generate placeholder
  console.log(`  [placeholder] ${slug}: ${saint.categorie}`)
  const buf1x = await generatePlaceholder(slug, saint.categorie, 256)
  fs.writeFileSync(outPath1x, buf1x)
  const buf2x = await generatePlaceholder(slug, saint.categorie, 512)
  fs.writeFileSync(outPath2x, buf2x)
}

async function main() {
  console.log('Optimizing saint avatars...')
  fs.mkdirSync(OUT_DIR, { recursive: true })

  if (!fs.existsSync(INBOX_DIR)) {
    console.log(`  (inbox not found: ${INBOX_DIR} — generating all as placeholders)`)
  }

  const missingSource: string[] = []

  for (const saint of SAINTS_CATALOG) {
    if (saint.source.url.length === 0 || saint.source.licence.length === 0) {
      missingSource.push(saint.slug)
    }
    await processSaint(saint)
  }

  if (missingSource.length > 0) {
    console.warn('\n⚠️  Saints without documented source:', missingSource.join(', '))
  }

  const total = String(SAINTS_CATALOG.length)
  console.log(`\nDone. ${total} saints processed.`)
  console.log(`Output: ${OUT_DIR}`)
}

main().catch((err: unknown) => {
  console.error(err)
  process.exit(1)
})
