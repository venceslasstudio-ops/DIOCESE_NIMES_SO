# Durcissement Vercel — checklist post-migration

> Créé le 2026-06-19 dans le cadre du plan d'amélioration (Phase 0).
> Ces étapes nécessitent un accès aux **dashboards** (Vercel, Upstash, Supabase,
> Resend) — elles ne peuvent pas être faites depuis le code. Le code est prêt et
> dégrade gracieusement tant qu'elles ne sont pas faites.

## 1. ✅ Activer le rate limiting (Upstash KV) — **bloquant sécurité**

Le code du rate limiter est branché (`lib/rate-limit/kv.ts` → `lib/kv/store.ts`)
mais reste **fail-open (inactif)** tant qu'aucun store KV n'est provisionné.

1. Vercel → projet → **Storage** → **Marketplace** → **Upstash** (Redis, plan free).
2. Lier la base au projet. Vercel injecte alors automatiquement les variables
   `KV_REST_API_URL` et `KV_REST_API_TOKEN` (scopes Production + Preview).
   - _Alternative_ : créer la base sur upstash.com et coller manuellement
     `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`.
3. Redéployer (les variables ne sont lues qu'au prochain déploiement).
4. Vérifier : enchaîner > 5 POST sur `/api/intentions-priere` → attendre un `429`.

Limites appliquées : voir [`docs/security/rate-limits.md`](../security/rate-limits.md).

## 2. ✅ Retirer `SKIP_ENV_VALIDATION` du runtime — **bloquant fiabilité**

`SKIP_ENV_VALIDATION` a été posé en dépannage pour débloquer un build. Au
**runtime**, il fait dégrader silencieusement une variable requise manquante en
chaîne vide (`''`) au lieu de lever une erreur explicite → un email ou un push
peut échouer sans alerte.

1. Vercel → Settings → **Environment Variables**.
2. S'assurer que ces variables **runtime** (scope Production) sont réellement
   définies, avec de vraies valeurs :
   - `RESEND_API_KEY`
   - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`
   - (+ Supabase, `DATABASE_URL`, `PAYLOAD_SECRET` — déjà présentes)
3. **Supprimer** `SKIP_ENV_VALIDATION` du scope Production (et Preview).
   - Le build reste protégé : `lib/env.ts` détecte `NEXT_PHASE === 'phase-production-build'`
     et dégrade en warning pendant `next build` sans cette variable.
4. Redéployer, vérifier `/api/health` → `200`.

## 3. 🔑 Roter le token exposé — **bloquant sécurité**

Un token Vercel a été utilisé en clair pendant la mise en place du déploiement
(cf. note de suivi). À roter par précaution.

- Vercel → Account Settings → **Tokens** → révoquer l'ancien, en générer un neuf.
- Si le token a servi à `vercel` CLI en local, mettre à jour `~/.vercel` / CI.
- Scripts de rotation des autres secrets disponibles dans
  [`scripts/security/`](../../scripts/security/) :
  `rotate-resend-key.ts`, `rotate-vapid.ts`, `rotate-supabase-keys.ts`,
  `rotate-payload-secret.ts`, `rotate-s3-keys.ts`.

## 4. 🔎 Activer la recherche (provider Postgres) — fonctionnel

Le provider Postgres (`to_tsvector`) ne nécessite aucune infra supplémentaire et
fonctionne sur la base Supabase existante.

1. Vercel → Env → `SEARCH_PROVIDER=postgres` (Production).
   - Le défaut code est désormais `postgres` (cf. `lib/env.ts`), cette étape
     n'est utile que pour surcharger explicitement.
2. Réindexer une fois : `pnpm search:reindex` (depuis un poste avec accès DB).
3. Vérifier `/recherche?q=messe`.

## 5. 📇 Saisir les contacts des 5 paroisses — fonctionnel (contenu)

Audit M3 : aucun téléphone/email n'est renseigné pour les paroisses (seul le
numéro d'astreinte obsèques est visible). Données à saisir dans Payload, pas dans
le code.

- `/admin` → collection **Paroisses** → pour chaque paroisse : téléphone, email,
  adresse, horaires d'accueil.

---

### État du code (déjà fait, automatique)

| Sujet            | Code                     | Action manuelle restante    |
| ---------------- | ------------------------ | --------------------------- |
| Rate limiting    | ✅ branché, fail-open    | Provisionner Upstash (§1)   |
| Validation env   | ✅ message + garde build | Retirer la var runtime (§2) |
| Recherche        | ✅ défaut `postgres`     | Réindexer (§4)              |
| Rotation secrets | ✅ scripts prêts         | Exécuter (§3)               |
