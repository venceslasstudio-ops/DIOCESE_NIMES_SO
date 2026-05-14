#!/usr/bin/env tsx
/**
 * Audit E2E suite — parcourt tests/e2e/*.spec.ts et génère un rapport markdown.
 * Usage : pnpm tsx scripts/qa/audit-e2e.ts
 */
import fs from 'node:fs'
import path from 'node:path'

const E2E_DIR = path.resolve('tests/e2e')
const REPORT_PATH = path.resolve('docs/qa/audit-e2e-report.md')

interface FileAudit {
  file: string
  tests: number
  skipped: number
  only: number
  waitForTimeoutCount: number
  waitForNetworkidle: number
  setTimeoutCount: number
  tags: string[]
  hasSkipWithoutComment: boolean
}

function auditFile(filePath: string): FileAudit {
  const content = fs.readFileSync(filePath, 'utf-8')
  const lines = content.split('\n')

  const testMatches = content.match(/test\s*\(/g) ?? []
  const skipMatches = content.match(/test\.skip\s*\(/g) ?? []
  const onlyMatches = content.match(/test\.only\s*\(/g) ?? []

  const waitForTimeoutCount = (content.match(/waitForTimeout/g) ?? []).length
  const waitForNetworkidle = (content.match(/waitForLoadState\s*\(\s*['"]networkidle['"]/g) ?? [])
    .length
  const setTimeoutCount = (content.match(/setTimeout/g) ?? []).length

  const tagRe = /@(smoke|critical|auth|rgpd)/g
  const tags = [...content.matchAll(tagRe)].map((m) => m[1]).filter((t): t is string => !!t)

  // Detect test.skip without comment justification
  let hasSkipWithoutComment = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    if (/test\.skip\s*\(/.test(line)) {
      // Accepte test.skip(true, 'raison'), test.skip(browserName !== 'chromium', 'raison') comme justifié
      const hasInlineJustification = /test\.skip\s*\([^)]*,\s*['"]/.test(line)
      const prevLine = lines[i - 1] ?? ''
      const hasPrevComment = prevLine.includes('//') || prevLine.includes('/*')
      if (!hasInlineJustification && !hasPrevComment) {
        hasSkipWithoutComment = true
        break
      }
    }
  }

  return {
    file: path.basename(filePath),
    tests: testMatches.length,
    skipped: skipMatches.length,
    only: onlyMatches.length,
    waitForTimeoutCount,
    waitForNetworkidle,
    setTimeoutCount,
    tags: [...new Set(tags)],
    hasSkipWithoutComment,
  }
}

function main() {
  const files = fs
    .readdirSync(E2E_DIR)
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => path.join(E2E_DIR, f))
    .sort()

  const audits = files.map(auditFile)

  const totalTests = audits.reduce((s, a) => s + a.tests, 0)
  const totalSkipped = audits.reduce((s, a) => s + a.skipped, 0)
  const totalOnly = audits.reduce((s, a) => s + a.only, 0)
  const totalWaitForTimeout = audits.reduce((s, a) => s + a.waitForTimeoutCount, 0)
  const totalWaitForNetworkidle = audits.reduce((s, a) => s + a.waitForNetworkidle, 0)
  const totalSetTimeout = audits.reduce((s, a) => s + a.setTimeoutCount, 0)

  const rows = audits
    .map(
      (a) =>
        `| ${a.file} | ${a.tests} | ${a.skipped} | ${a.only} | ${a.waitForTimeoutCount} | ${a.waitForNetworkidle} | ${a.setTimeoutCount} | ${a.tags.join(', ') || '—'} | ${a.hasSkipWithoutComment ? '⚠️' : '✅'} |`,
    )
    .join('\n')

  const report = `# Audit E2E Report

> Généré le : ${new Date().toISOString()}

## Résumé global

| Métrique | Valeur |
|----------|--------|
| Fichiers analysés | ${audits.length} |
| Tests totaux | ${totalTests} |
| test.skip | ${totalSkipped} |
| test.only | ${totalOnly} |
| waitForTimeout | ${totalWaitForTimeout} |
| waitForLoadState('networkidle') | ${totalWaitForNetworkidle} |
| setTimeout | ${totalSetTimeout} |

## Tableau détaillé par fichier

| Fichier | Tests | Skip | Only | waitForTimeout | networkidle | setTimeout | Tags | Skip commenté |
|---------|-------|------|------|----------------|-------------|------------|------|---------------|
${rows}

## Action items

- [ ] **0 test.only** — ${totalOnly === 0 ? '✅ OK' : `❌ ${totalOnly} trouvé(s)`}
- [ ] **0 waitForTimeout** — ${totalWaitForTimeout === 0 ? '✅ OK' : `❌ ${totalWaitForTimeout} trouvé(s)`}
- [ ] **0 waitForLoadState('networkidle')** — ${totalWaitForNetworkidle === 0 ? '✅ OK' : `❌ ${totalWaitForNetworkidle} trouvé(s)`}
- [ ] **test.skip justifiés** — ${audits.some((a) => a.hasSkipWithoutComment) ? '❌ skip sans commentaire détecté' : '✅ OK'}
`

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true })
  fs.writeFileSync(REPORT_PATH, report, 'utf-8')

  console.log(`Audit report written to ${REPORT_PATH}`)
}

main()
