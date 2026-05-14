/**
 * Rotation S3 Secret Access Key (Supabase Storage)
 * Procedure : https://supabase.com/docs/guides/storage/s3/compatibility
 */

console.log(`
=== Rotation S3_SECRET_ACCESS_KEY ===
1. Supabase Dashboard → Project Settings → Storage → S3 Access Keys → Create new key.
2. Cloudflare Pages → Settings → Environment Variables :
   - S3_ACCESS_KEY_ID = <new_access_key>
   - S3_SECRET_ACCESS_KEY = <new_secret>
3. Trigger redeploy.
4. Test upload média.
5. Revoke old key in Supabase Dashboard.
`)
