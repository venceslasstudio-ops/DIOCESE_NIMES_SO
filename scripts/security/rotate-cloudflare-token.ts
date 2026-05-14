/**
 * Rotation Cloudflare API Token
 * Procedure : https://developers.cloudflare.com/api/tokens/
 */

console.log(`
=== Rotation CLOUDFLARE_API_TOKEN ===
1. Cloudflare Dashboard → My Profile → API Tokens → Create Token.
2. Cloudflare Pages → Settings → Environment Variables :
   - CLOUDFLARE_API_TOKEN = <new>
3. Trigger redeploy.
4. Vérifier purge CDN (si utilisé par story 8.3).
5. Revoke old token in Cloudflare Dashboard.
`)
