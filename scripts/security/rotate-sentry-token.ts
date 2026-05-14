/**
 * Rotation Sentry Auth Token
 * Procedure : https://docs.sentry.io/account/auth-tokens/
 */

console.log(`
=== Rotation SENTRY_AUTH_TOKEN ===
1. Sentry Dashboard → Account → API → Auth Tokens → Create New Token.
2. Cloudflare Pages → Settings → Environment Variables :
   - SENTRY_AUTH_TOKEN = <new>
3. Trigger redeploy.
4. Vérifier upload sourcemaps sur prochain build.
5. Revoke old token in Sentry Dashboard.
`)
