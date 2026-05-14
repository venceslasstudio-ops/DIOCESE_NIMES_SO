/**
 * Crée une issue GitHub reminder pour la prochaine rotation de secret.
 * Usage : pnpm tsx scripts/security/schedule-next-rotation.ts --secret=<name> --date=2027-01-15
 */

const args = process.argv.slice(2)
const secretArg = args.find((a) => a.startsWith('--secret='))?.split('=')[1]
const dateArg = args.find((a) => a.startsWith('--date='))?.split('=')[1]

if (!secretArg || !dateArg) {
  console.error(
    'Usage: pnpm tsx scripts/security/schedule-next-rotation.ts --secret=<name> --date=YYYY-MM-DD',
  )
  process.exit(1)
}

const title = `[rotation-secret] Rotation ${secretArg} prévue le ${dateArg}`
const body = `\n## Rotation à planifier\n\n- **Secret** : ${secretArg}\n- **Date prévue** : ${dateArg}\n- **Runbook** : docs/runbooks/secrets-rotation.md\n\n## Checklist\n- [ ] Script de rotation exécuté\n- [ ] Variables d'environnement mises à jour\n- [ ] Redeploy effectué\n- [ ] Tests de smoke passés\n- [ ] Date "Prochaine rotation" mise à jour dans le runbook\n`

console.log(`\n=== Issue GitHub à créer ===`)
console.log(`Title: ${title}`)
console.log(`Body:\n${body}`)
console.log(`\nLabel: rotation-secret`)
console.log(`Milestone: ${dateArg}`)
console.log(
  `\n⚠️  Ce script affiche le template. Pour créer l'issue automatiquement,\najoutez un token GITHUB_TOKEN et utilisez l'API GitHub.`,
)
