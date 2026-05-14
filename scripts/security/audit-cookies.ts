/**
 * Audit script : parse tous les cookies.set(...) du codebase + middleware
 * pour générer un inventaire structuré.
 *
 * Usage : pnpm tsx scripts/security/audit-cookies.ts
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs'
import { join, relative } from 'path'

interface CookieEntry {
  name: string
  setBy: string
  httpOnly?: boolean
  secure?: boolean
  sameSite?: string
  path?: string
  maxAge?: number
  prefix?: string
  note?: string
}

function collectFiles(dir: string, out: string[]): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (
        ['node_modules', '.next', '_bmad', '_bmad-output', '.git', '.claude', '.agents'].includes(
          entry.name,
        )
      )
        continue
      collectFiles(join(dir, entry.name), out)
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      out.push(join(dir, entry.name))
    }
  }
}

const files: string[] = []
collectFiles('.', files)

const entries: CookieEntry[] = []

for (const file of files) {
  const content = readFileSync(file, 'utf-8')

  // Match response.cookies.set(...) ou cookieStore.set(...)
  const regex = /\.(?:cookies|cookieStore)\.set\s*\(\s*['"`]([^'"`]+)['"`]/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    const name = match[1]!
    const setBy = relative('.', file)

    // Heuristique : chercher les options autour du match
    const start = Math.max(0, match.index - 300)
    const end = Math.min(content.length, match.index + 300)
    const context = content.slice(start, end)

    const httpOnly = /httpOnly\s*:\s*true/i.test(context)
    const secure = /secure\s*:\s*true/i.test(context)
    const sameSiteMatch = /sameSite\s*:\s*['"`](\w+)['"`]/i.exec(context)
    const pathMatch = /path\s*:\s*['"`]([^'"`]+)['"`]/i.exec(context)
    const maxAgeMatch = /maxAge\s*:\s*(\d+)/i.exec(context)

    entries.push({
      name,
      setBy,
      httpOnly,
      secure,
      sameSite: sameSiteMatch?.[1]?.toLowerCase() ?? undefined,
      path: pathMatch?.[1] ?? undefined,
      maxAge: maxAgeMatch?.[1] ? parseInt(maxAgeMatch[1], 10) : undefined,
    })
  }
}

// Ajout manuel des cookies set par des librairies tierces
entries.push(
  {
    name: 'sb-<ref>-auth-token',
    setBy: 'Supabase SDK (lib/supabase/middleware.ts)',
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    note: 'Session Supabase Auth. Contrainte SDK, prefixe non modifiable.',
  },
  {
    name: 'payload-token',
    setBy: 'Payload CMS admin (@payloadcms/next)',
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/admin',
    maxAge: 7 * 24 * 60 * 60,
    note: '__Host- prefixe si Payload v3 le supporte (à vérifier).',
  },
  {
    name: 'theme',
    setBy: 'Client store (lib/appearance)',
    httpOnly: false,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 365 * 24 * 60 * 60,
    note: 'Non HttpOnly car lu côté client pour anti-flash.',
  },
)

// Dédoublonnage
const seen = new Set<string>()
const unique = entries.filter((e) => {
  const key = `${e.name}|${e.setBy}`
  if (seen.has(key)) return false
  seen.add(key)
  return true
})

const md = `# Inventaire des cookies

> Généré automatiquement par \`scripts/security/audit-cookies.ts\`

| Cookie | Set par | HttpOnly | Secure | SameSite | Path | Max-Age | Note |
|---|---|---|---|---|---|---|---|
${unique.map((e) => `| ${e.name} | ${e.setBy} | ${e.httpOnly ? 'oui' : e.httpOnly === false ? 'non' : '—'} | ${e.secure ? 'oui' : e.secure === false ? 'non' : '—'} | ${e.sameSite ?? '—'} | ${e.path ?? '—'} | ${e.maxAge ? `${e.maxAge} s` : '—'} | ${e.note ?? '—'} |`).join('\n')}

## Durcissements appliqués (story 9.4)

- \`qr_last_scan\` → \`secure: true\` en production.
- Tous les cookies tiers (Supabase, Payload) héritent de leurs propres defaults sécurisés.
- Cookies non-essentiels (\`theme\`) restent non-HttpOnly car lus côté client.
`

writeFileSync('docs/security/cookies.md', md)
console.log(`✅ docs/security/cookies.md généré (${unique.length} cookies trouvés)`)
