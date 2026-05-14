# Threat model (STRIDE simplifié)

> Document produit par story 9.4

## Data-flow diagram

```
User (Browser/PWA)
    ↓ HTTPS
Cloudflare (CDN + WAF + SSL termination)
    ↓
Next.js (Cloudflare Pages)
    ↓
    ├── Supabase (Auth + DB + Storage)
    ├── Resend (Email)
    ├── Plausible (Analytics cookie-less)
    ├── Sentry (Error tracking)
    ├── Meilisearch Fly.io (Search)
    └── AELF (Lectures du jour)
```

## Trust boundaries

1. Browser ↔ Cloudflare : TLS 1.3, HSTS preload
2. Cloudflare ↔ Next.js : HTTPS, headers de défense
3. Next.js ↔ Supabase : JWT signé, RLS, secrets chiffrés
4. Next.js ↔ Tiers (Resend, Sentry, etc.) : API keys, allowlist hosts

## 12 menaces prioritaires

| #   | Menace                                   | Score | Mitigation existante                                                     | Gap                                    | Action                 |
| --- | ---------------------------------------- | ----- | ------------------------------------------------------------------------ | -------------------------------------- | ---------------------- |
| 1   | Spoofing identity (JWT volé)             | M     | Supabase Auth HS256, refresh token rotatif, session côté cookie HttpOnly | —                                      | OK                     |
| 2   | Tampering JWT payload                    | M     | Signature HS256 vérifiée côté Supabase                                   | —                                      | OK                     |
| 3   | Repudiation actions admin                | L     | AuditLog Payload (`lib/audit/log-transition.ts`)                         | Dashboard admin non filtrable par date | Story future           |
| 4   | Information disclosure intentions prière | H     | RLS Supabase, accès authentifié                                          | —                                      | OK                     |
| 5   | DoS endpoints publics                    | M     | Rate-limit KV (`lib/rate-limit/kv.ts`)                                   | —                                      | OK                     |
| 6   | Elevation via Payload access bypass      | M     | Access control per-collection, middleware admin guard                    | —                                      | OK                     |
| 7   | Disclosure données analytics             | L     | Plausible cookie-less, IP non stockée                                    | —                                      | OK                     |
| 8   | Fuite credentials (env vars)             | H     | Cloudflare env encryption, gitleaks CI                                   | Rotation manuelle lourde               | Scripts auto story 9.4 |
| 9   | SSRF interne via fetch sortant           | M     | `lib/security/safe-fetch.ts` allowlist                                   | —                                      | OK                     |
| 10  | XSS reflected                            | M     | CSP nonce strict-dynamic, échappement React                              | —                                      | OK                     |
| 11  | Clickjacking                             | L     | `frame-ancestors 'none'`, X-Frame-Options DENY                           | —                                      | OK                     |
| 12  | Supply-chain (dépendance compromise)     | M     | pnpm audit, Renovate, SBOM CycloneDX                                     | —                                      | OK                     |

## Revue

- Prochaine revue : à chaque nouvelle collection Payload ou endpoint public.
