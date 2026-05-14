# Audit OWASP Top 10 (2021)

> Document produit par story 9.4

| #   | Catégorie                          | Statut          | Contrôles                                                                                                          | Story de référence |
| --- | ---------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------ |
| A01 | Broken access control              | **OK**          | Payload `access` per-collection, RLS Supabase, middleware admin guard                                              | 1.x, 6.x           |
| A02 | Cryptographic failures             | **OK**          | TLS partout (HSTS), bcrypt Payload, env vars chiffrées Cloudflare, JWT HS256 Supabase                              | 1.x, 9.4           |
| A03 | Injection                          | **OK**          | Drizzle ORM paramétré, Meilisearch SDK paramétré, raw SQL fallback Postgres avec `pg` parameterized queries        | 8.7                |
| A04 | Insecure design                    | **OK**          | Threat model documenté `docs/security/threat-model.md`                                                             | 9.4                |
| A05 | Security misconfig                 | **OK** post-9.4 | Headers HTTP, debug off prod, cookies durcis, error pages génériques                                               | 9.4                |
| A06 | Vulnerable components              | **OK**          | pnpm audit 0 high, Renovate, SBOM                                                                                  | 1.13, 9.4          |
| A07 | Auth & identification failures     | **OK**          | Supabase Auth, rate-limit login (KV), 2FA optionnel (Supabase TOTP)                                                | 1.7, 6.x           |
| A08 | Software & data integrity failures | **OK**          | Signatures webhooks (Resend HMAC, push VAPID), sourcemaps signés, SBOM                                             | 1.16, 9.4          |
| A09 | Logging & monitoring failures      | **OK**          | Pino + Logtail, AuditLog Payload, Sentry, CSP reports, 30j retention                                               | 1.16, 6.x, 9.4     |
| A10 | SSRF                               | **OK**          | Allowlist fetch outbound (`lib/security/safe-fetch.ts`) : AELF, WordPress diocèse, Meilisearch — vérification host | 9.4                |

## safe-fetch

`lib/security/safe-fetch.ts` enveloppe `fetch()` côté serveur :

- Vérifie host dans allowlist `SSRF_ALLOWED_HOSTS` (env Zod)
- Bloque IPs privées (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 169.254.0.0/16, ::1, fc00::/7)
- Bloque protocoles non http/https

## Migration fetchs existants

Les fetchs sortants suivants ont été migrés vers `safeFetch` :

- `lib/aelf/client.ts` → `api.aelf.org`
- `hooks/wp-sync/after-change-document.ts` → WordPress diocèse
- `lib/search/index-queue.ts` → Meilisearch Fly.io
