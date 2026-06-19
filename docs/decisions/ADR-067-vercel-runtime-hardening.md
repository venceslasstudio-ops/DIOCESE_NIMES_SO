# ADR-067 — Durcissement du runtime Vercel (cold-start, KV, CDN)

**Statut :** Accepté
**Date :** 2026-06-19
**Auteur :** Claude Code (plan d'amélioration autonome — Phases 0/1)

---

## Contexte

La plateforme a migré de Cloudflare Pages vers **Vercel Hobby** (monolithe
Next.js + Payload, cf. décision « Vercel free tier »). Cette migration a laissé
plusieurs résidus Cloudflare inopérants à l'exécution et un comportement
serverless à cadrer :

1. **Cold-start** : sur des fonctions serverless froides + pooler Supabase
   distant, les pages se figeaient au timeout. Des correctifs successifs ont
   été appliqués (pool `max` 1 → 10, `connectionTimeoutMillis` 5 s → 15 s, ping
   santé léger via `pg`). La prod répond aujourd'hui en **~3,5 s à froid /
   ~0,4 s à chaud** (DB ~85 ms).
2. **Rate limiting** : `lib/rate-limit/kv.ts` dépendait du binding Cloudflare KV
   `RATE_LIMIT_KV`, **absent du runtime Vercel** → `checkKVRateLimit()` était un
   no-op silencieux dans ~80 routes/actions. Aucune protection réelle.
3. **Purge CDN** : `lib/cdn/purge-cloudflare.ts` tapait l'API Cloudflare →
   inopérant sur Vercel.

## Décision

1. **Cold-start accepté en l'état (Hobby), atténué par l'UX.** On ne combat plus
   le cold-start par de l'infrastructure (pas de warmer payant, pas de migration
   hors Hobby). Le pool est dimensionné (`max: 10`), le ping santé est léger, et
   les segments de navigation principaux exposent un `loading.tsx`
   (squelettes) : un démarrage froid se traduit par un _skeleton_, jamais par un
   écran figé. Cible : **TTFB froid < 4 s**, acceptable pour un usage
   communautaire non temps-réel.
2. **Rate limiting via Upstash Redis (REST).** Nouveau store partagé
   `lib/kv/store.ts` (API REST Upstash, `fetch`, Edge + Node safe, zéro
   dépendance). Lit `UPSTASH_REDIS_REST_*` ou les alias Vercel KV
   `KV_REST_API_*`. `checkKVRateLimit()` devient un compteur à fenêtre fixe réel,
   **fail-open** sans store ou en cas de panne. Activation = provisionner Upstash
   côté Vercel (cf. `docs/ops/vercel-hardening-checklist.md`).
3. **Purge CDN supprimée.** Le PDF de feuille paroissiale est servi par
   `/api/feuille/[paroisse]` avec `s-maxage=600` + `stale-while-revalidate=86400`.
   La nouvelle version se propage en **≤ 10 min** sans purge active — acceptable
   pour un hebdomadaire. Le module Cloudflare et son appel sont retirés.

## Conséquences

- **+** Rate limiting réellement actif dès le provisioning Upstash, sans toucher
  aux ~80 appelants existants.
- **+** Moins de code mort / cross-plateforme ; intentions de cache explicites.
- **+** Dégradation gracieuse partout (fail-open KV, skeleton cold-start).
- **−** Le rate limiting reste **inactif tant qu'Upstash n'est pas provisionné**
  (étape manuelle dashboard, documentée et tracée).
- **−** Fraîcheur de la feuille bornée à `s-maxage` (10 min) au lieu d'une purge
  immédiate. Réversible en abaissant `s-maxage` si besoin.

## Voir aussi

- `docs/ops/vercel-hardening-checklist.md` — étapes manuelles (Upstash, env, rotation).
- `docs/security/rate-limits.md` — inventaire des limites.
- ADR-066 — optimisations de performance (requêtes DB / cache).
