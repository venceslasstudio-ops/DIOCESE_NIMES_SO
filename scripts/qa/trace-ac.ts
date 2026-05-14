#!/usr/bin/env tsx
/**
 * Traceability AC — parcourt les stories et les specs pour générer une matrice.
 * Usage : pnpm tsx scripts/qa/trace-ac.ts
 */
import fs from 'node:fs'
import path from 'node:path'

const STORIES_DIR = path.resolve('_bmad-output/implementation-artifacts')
const E2E_DIR = path.resolve('tests/e2e')
const INTEGRATION_DIR = path.resolve('tests/integration')
const REPORT_PATH = path.resolve('docs/qa/traceability-matrix.md')

function extractACs(content: string): { story: string; acs: string[] } {
  const storyMatch = /^# Story (\S+)/m.exec(content)
  const story = storyMatch?.[1] ?? 'unknown'
  const acMatches = [...content.matchAll(/^\d+\.\s+\*\*AC-\d+[^*]+\*\*/gm)]
  return {
    story,
    acs: acMatches.map((m) =>
      m[0]
        .replace(/^\d+\.\s+\*\*/, '')
        .replace(/\*\*$/, '')
        .trim(),
    ),
  }
}

function findTagRefs(specPath: string): { file: string; tags: string[] } {
  const content = fs.readFileSync(specPath, 'utf-8')
  const tags = [...content.matchAll(/@ac:(\S+)/g)].map((m) => m[1]).filter((t): t is string => !!t)
  return { file: path.basename(specPath), tags: [...new Set(tags)] }
}

function main() {
  const storyFiles = fs
    .readdirSync(STORIES_DIR)
    .filter((f) => /^\d+-/.test(f) && f.endsWith('.md'))
    .map((f) => path.join(STORIES_DIR, f))

  const allACs: { story: string; acs: string[] }[] = []
  for (const sf of storyFiles) {
    allACs.push(extractACs(fs.readFileSync(sf, 'utf-8')))
  }

  const e2eSpecs = fs
    .readdirSync(E2E_DIR)
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => path.join(E2E_DIR, f))
  const intSpecs = fs
    .readdirSync(INTEGRATION_DIR)
    .filter((f) => f.endsWith('.test.ts'))
    .map((f) => path.join(INTEGRATION_DIR, f))
  const allSpecs = [...e2eSpecs, ...intSpecs].map(findTagRefs)

  const acToSpecs = new Map<string, string[]>()
  for (const spec of allSpecs) {
    for (const tag of spec.tags) {
      const cur = acToSpecs.get(tag) ?? []
      cur.push(spec.file)
      acToSpecs.set(tag, cur)
    }
  }

  let rows = ''
  let totalACs = 0
  let traced = 0
  for (const { story, acs } of allACs) {
    for (const ac of acs) {
      totalACs++
      const key = `${story}-${ac}`
      const specs = acToSpecs.get(key)
      if (specs) {
        traced++
        rows += `| ${story} | ${ac} | ${specs.join(', ')} | traced |\n`
      } else {
        rows += `| ${story} | ${ac} | — | missing |\n`
      }
    }
  }

  const report = `# Traceability Matrix

> Généré le : ${new Date().toISOString()}

## Résumé

| Métrique | Valeur |
|----------|--------|
| Stories analysées | ${allACs.length} |
| AC totaux | ${totalACs} |
| AC tracés | ${traced} |
| Couverture | ${totalACs > 0 ? ((traced / totalACs) * 100).toFixed(1) : '0'}% |

## Matrice Story × AC × Spec

| Story | AC | Spec(s) | Statut |
|-------|-----|---------|--------|
${rows}
`

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true })
  fs.writeFileSync(REPORT_PATH, report, 'utf-8')

  console.log(`Traceability report written to ${REPORT_PATH}`)
}

main()
