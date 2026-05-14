#!/usr/bin/env tsx
/**
 * Flake report — parse les .last-run.json Playwright et artefacts CI pour
 * identifier les 10 specs les plus flaky historiquement.
 * Usage : pnpm tsx scripts/qa/flake-report.ts
 */
import fs from 'node:fs'
import path from 'node:path'

const TEST_RESULTS_DIR = path.resolve('test-results')
const REPORT_PATH = path.resolve('docs/qa/flake-fixes.md')

interface FlakeEntry {
  file: string
  test: string
  flaky: number
  passed: number
  failed: number
}

function parseLastRun(dir: string): FlakeEntry[] {
  const entries: FlakeEntry[] = []
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.last-run.json'))
  for (const file of files) {
    const content = fs.readFileSync(path.join(dir, file), 'utf-8')
    // Playwright .last-run.json structure may vary; we do a best-effort parse
    try {
      const data = JSON.parse(content)
      const testFile = data.testFile ?? file.replace('.last-run.json', '.spec.ts')
      const flaky = data.status === 'flaky' ? 1 : 0
      entries.push({
        file: testFile,
        test: data.title ?? 'unknown',
        flaky,
        passed: data.status === 'passed' ? 1 : 0,
        failed: data.status === 'failed' ? 1 : 0,
      })
    } catch {
      // ignore malformed
    }
  }
  return entries
}

function main() {
  const allEntries: FlakeEntry[] = fs.existsSync(TEST_RESULTS_DIR)
    ? parseLastRun(TEST_RESULTS_DIR)
    : []

  // Aggregate by file
  const byFile = new Map<string, { flaky: number; passed: number; failed: number }>()
  for (const e of allEntries) {
    const cur = byFile.get(e.file) ?? { flaky: 0, passed: 0, failed: 0 }
    cur.flaky += e.flaky
    cur.passed += e.passed
    cur.failed += e.failed
    byFile.set(e.file, cur)
  }

  const sorted = [...byFile.entries()]
    .map(([file, stats]) => ({
      file,
      ...stats,
      rate:
        stats.flaky + stats.failed > 0
          ? stats.flaky / (stats.flaky + stats.passed + stats.failed)
          : 0,
    }))
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 10)

  const rows = sorted
    .map(
      (s) =>
        `| ${s.file} | ${s.flaky} | ${s.passed} | ${s.failed} | ${(s.rate * 100).toFixed(1)}% |`,
    )
    .join('\n')

  const report = `# Flake Fixes Journal

> Généré le : ${new Date().toISOString()}

## Top 10 specs les plus flaky

| Fichier | Flaky | Passed | Failed | Flake rate |
|---------|-------|--------|--------|------------|
${rows || '| _Aucune donnée_ | — | — | — | — |'}

## Stratégies appliquées

- Remplacer waitForTimeout par expect(locator).toBeVisible() ou expect.poll(...).
- Remplacer waitForLoadState('networkidle') par des assertions sur le DOM.
- Utiliser expect(...).toPass({ intervals: [100, 500, 1000] }) pour les assertions instables.
- Augmenter actionTimeout sur Mobile Low-End (15_000 ms).
- Figer l'horloge (freezeAt) pour les specs calendrier / RRULE.

## Fixes récents

_À compléter au fil des corrections._
`

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true })
  fs.writeFileSync(REPORT_PATH, report, 'utf-8')

  console.log(`Flake report written to ${REPORT_PATH}`)
}

main()
