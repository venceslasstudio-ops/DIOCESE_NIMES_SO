/**
 * Rotation Resend API key
 * Procedure : https://resend.com/docs/dashboard/api-keys
 */

console.log(`
=== Rotation RESEND_API_KEY ===
1. Resend Dashboard → API Keys → Create new key.
2. Cloudflare Pages → Settings → Environment Variables :
   - RESEND_API_KEY = <new>
3. Trigger redeploy.
4. Test envoi email (newsletter pilot).
5. Revoke old key in Resend Dashboard.
`)
