#!/usr/bin/env node
/**
 * Génère les tailles PWA depuis un PNG source 1024×1024.
 *
 * Usage :
 *   node scripts/generate-pwa-icons.mjs <source.png> <output-dir>
 *
 * Exemple :
 *   node scripts/generate-pwa-icons.mjs ~/Downloads/icon-contributeur-1024.png apps/contributeur/public/icons
 *
 * Génère :
 *   icon-16.png, icon-32.png, icon-180.png (apple-touch-icon),
 *   icon-192.png, icon-256.png, icon-384.png, icon-512.png,
 *   icon-maskable-512.png (copie de la source, à toi de t'assurer du safe zone),
 *   favicon.png (32×32).
 *
 * Dépendance : `sips` (intégré à macOS) — aucune npm install requise.
 */

import { execSync } from 'node:child_process'
import { existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { resolve, basename } from 'node:path'
import { homedir } from 'node:os'

const SIZES = [16, 32, 180, 192, 256, 384, 512]

function expandHome(p) {
  if (p.startsWith('~/')) return resolve(homedir(), p.slice(2))
  return resolve(p)
}

function main() {
  const [, , srcArg, outArg] = process.argv
  if (!srcArg || !outArg) {
    console.error('Usage: node scripts/generate-pwa-icons.mjs <source.png> <output-dir>')
    process.exit(1)
  }
  const src = expandHome(srcArg)
  const outDir = expandHome(outArg)

  if (!existsSync(src)) {
    console.error(`✗ Source introuvable : ${src}`)
    process.exit(1)
  }
  mkdirSync(outDir, { recursive: true })

  console.log(`Source : ${src}`)
  console.log(`Sortie : ${outDir}`)
  console.log('')

  for (const size of SIZES) {
    const out = resolve(outDir, `icon-${size}.png`)
    execSync(`sips -s format png -z ${size} ${size} "${src}" --out "${out}"`, {
      stdio: ['ignore', 'ignore', 'inherit'],
    })
    console.log(`✓ icon-${size}.png`)
  }

  copyFileSync(src, resolve(outDir, 'icon-maskable-512.png'))
  console.log('✓ icon-maskable-512.png (copie source — vérifie le safe zone)')

  copyFileSync(resolve(outDir, 'icon-32.png'), resolve(outDir, 'favicon.png'))
  console.log('✓ favicon.png (alias 32×32)')

  console.log('')
  console.log(`Terminé · ${SIZES.length + 2} fichiers dans ${outDir}`)
  console.log(`Source : ${basename(src)}`)
}

main()
