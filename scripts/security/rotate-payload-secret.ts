/**
 * Rotation Payload Secret
 * Impact : invalide toutes les sessions admin.
 */

import { execSync } from 'child_process'

const newSecret = execSync('openssl rand -hex 32').toString().trim()

console.log(`
=== Rotation PAYLOAD_SECRET ===
⚠️  Cette action invalide toutes les sessions admin.
Nouveau secret généré : ${newSecret}

Étapes :
1. Alerter l'équipe admin : maintenance 5 min.
2. Cloudflare Pages → Settings → Environment Variables :
   - PAYLOAD_SECRET = ${newSecret}
3. Trigger redeploy immédiat.
4. Tous les admins doivent se reconnecter.
`)
