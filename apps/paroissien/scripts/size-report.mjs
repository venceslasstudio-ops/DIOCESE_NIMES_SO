#!/usr/bin/env node
/**
 * Mesure la taille du bundle Cloudflare Workers (handler.mjs) du sous-projet
 * paroissien. À exécuter après `pnpm --filter @nso/paroissien build:cf`.
 *
 * Output:
 *   raw    = taille fichier brut (sans compression)
 *   gzip   = taille après gzip -9 (cf. Workers Free limit = 3 MiB)
 */
import { execSync } from 'node:child_process'
import { existsSync, statSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import path from 'node:path'

const root = path.resolve(import.meta.dirname, '..')
const handler = path.join(
  root,
  '.open-next',
  'server-functions',
  'default',
  'apps',
  'paroissien',
  'handler.mjs',
)
const handlerAlt = path.join(root, '.open-next', 'server-functions', 'default', 'handler.mjs')

const file = existsSync(handler) ? handler : existsSync(handlerAlt) ? handlerAlt : null
if (!file) {
  console.error(`[size-report] handler.mjs introuvable.`)
  console.error(`  Lance d'abord: pnpm --filter @nso/paroissien build:cf`)
  process.exit(1)
}

const raw = statSync(file).size
const content = readFileSync(file)
const gz = gzipSync(content, { level: 9 }).length

function human(n) {
  const mib = n / 1024 / 1024
  return `${mib.toFixed(2)} MiB (${(n / 1024).toFixed(0)} KiB / ${n} B)`
}

console.log(`handler.mjs path : ${path.relative(root, file)}`)
console.log(`raw              : ${human(raw)}`)
console.log(`gzip (-9)        : ${human(gz)}`)
console.log(`Workers Free cap : 3.00 MiB gzip`)
console.log(`Status           : ${gz < 3 * 1024 * 1024 ? 'OK' : 'OVER LIMIT'}`)

// Bonus: top contributors via meta.json si disponible
const metaPath = file + '.meta.json'
if (existsSync(metaPath)) {
  try {
    const meta = JSON.parse(readFileSync(metaPath, 'utf8'))
    console.log('\nTop modules (de meta.json):')
    const items = Object.entries(meta?.modules ?? meta?.inputs ?? {})
      .map(([k, v]) => [k, v?.bytes ?? v?.size ?? 0])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
    for (const [k, v] of items) {
      console.log(`  ${(v / 1024).toFixed(1).padStart(7)} KiB  ${k}`)
    }
  } catch (e) {
    console.warn('[size-report] meta.json non parseable:', e.message)
  }
}

try {
  console.log('\nLargest .open-next files:')
  const out = execSync(
    `find "${path.join(root, '.open-next')}" -type f -size +50k -exec ls -lh {} \\; 2>/dev/null | awk '{print $5, $9}' | sort -rh | head -10`,
    { encoding: 'utf8' },
  )
  console.log(out)
} catch {
  // ignore
}
