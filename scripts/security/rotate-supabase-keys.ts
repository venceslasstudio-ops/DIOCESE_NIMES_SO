/**
 * Rotation Supabase keys
 * Procedure : https://supabase.com/docs/guides/platform/api-keys
 *
 * 1. Generate new keys in Supabase Dashboard → Project Settings → API.
 * 2. Update Cloudflare Pages env vars.
 * 3. Redeploy.
 * 4. Revoke old keys.
 */

console.log(`
=== Rotation SUPABASE_SECRET_KEY + SUPABASE_PUBLISHABLE_KEY ===
1. Supabase Dashboard → Project Settings → API → Generate new keys.
2. Cloudflare Pages → Settings → Environment Variables :
   - SUPABASE_SECRET_KEY = <new>
   - SUPABASE_PUBLISHABLE_KEY = <new>
3. Trigger redeploy.
4. Test auth flow (/connexion).
5. Revoke old keys in Supabase Dashboard.
`)
