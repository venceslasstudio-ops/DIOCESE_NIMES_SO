/**
 * Rotation VAPID keys
 * Impact : invalide toutes les subscriptions push existantes.
 */

import { execSync } from 'child_process'

const newPublic = execSync('npx web-push generate-vapid-keys --json 2>/dev/null || echo ""')
  .toString()
  .trim()

console.log(`
=== Rotation VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY ===
⚠️  Cette action invalide toutes les subscriptions push.
Nouvelles clés : ${newPublic}

Étapes :
1. Comms 7 j avant via newsletter + push in-app.
2. Générer nouvelle paire VAPID (web-push generate-vapid-keys).
3. Cloudflare Pages → Settings → Environment Variables :
   - VAPID_PUBLIC_KEY = <new_public>
   - VAPID_PRIVATE_KEY = <new_private>
4. Trigger redeploy.
5. Les utilisateurs se ré-abonnent automatiquement au prochain visit
   (service worker récupère la nouvelle clé publique).
`)
