/**
 * Génère un SBOM CycloneDX au format JSON.
 * Usage : pnpm tsx scripts/security/generate-sbom.ts
 */

import { execSync } from 'child_process'
import { existsSync, mkdirSync } from 'fs'

const outDir = 'docs/sbom'
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true })

const sha = execSync('git rev-parse --short HEAD').toString().trim()
const outFile = `${outDir}/sbom-${sha}.json`

try {
  execSync(`pnpm dlx @cyclonedx/cyclonedx-npm --output-file ${outFile}`, { stdio: 'inherit' })
  console.log(`✅ SBOM généré : ${outFile}`)
} catch {
  console.error('❌ Échec generation SBOM. Verifiez que @cyclonedx/cyclonedx-npm est installable.')
  process.exit(1)
}
