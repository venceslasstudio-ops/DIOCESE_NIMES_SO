#!/usr/bin/env tsx
/**
 * Lint custom : warn si une spec mentionne calendrier|rrule|intention|expire|veille
 * sans appeler freezeAt.
 * Usage : pnpm tsx scripts/qa/lint-clock.ts
 */
import fs from 'node:fs'
import path from 'node:path'

const E2E_DIR = path.resolve('tests/e2e')
const KEYWORDS = /calendrier|rrule|intention|expire|veille/i

function main() {
  const files = fs
    .readdirSync(E2E_DIR)
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => path.join(E2E_DIR, f))

  let issues = 0
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf-8')
    if (KEYWORDS.test(content) && !content.includes('freezeAt')) {
      console.warn(`⚠️  ${path.basename(file)} mentionne un mot-clé temporel sans freezeAt`)
      issues++
    }
  }

  if (issues === 0) {
    console.log('✅ Aucune spec temporelle sans freezeAt détectée.')
  } else {
    console.log(`\n${issues} fichier(s) à corriger.`)
    process.exit(1)
  }
}

main()
