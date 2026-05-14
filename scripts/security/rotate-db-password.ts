/**
 * Rotation DATABASE_URL (mot de passe Postgres Supabase)
 * Impact : redeploy requis.
 */

console.log(`
=== Rotation DATABASE_URL (mot de passe) ===
⚠️  Cette action nécessite un redeploy.

Étapes :
1. Supabase Dashboard → Database → Connection Pooling → Reset password.
2. Mettre à jour DATABASE_URL avec le nouveau mot de passe.
3. Mettre à jour DATABASE_URL_MIGRATE si distinct.
4. Trigger redeploy immédiat.
5. Vérifier connexion DB (pnpm payload:migrate:status).
`)
