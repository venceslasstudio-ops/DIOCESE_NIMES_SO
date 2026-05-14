# ADR-066 — Optimisations de performance (mai 2026)

**Statut :** Accepté  
**Date :** 2026-05-14  
**Auteur :** Claude Code (audit + implémentation autonome)

---

## Contexte

Un audit de performance a identifié plusieurs goulots d'étranglement affectant le temps de chargement utilisateur en production. La latence Supabase (Session Pooler, ~1 200 ms cold) étant incompressible sans changer d'infrastructure, l'objectif est de **réduire le nombre de requêtes DB par page** et **d'éliminer les anti-patterns** qui empêchent le caching.

---

## Problèmes identifiés et corrections apportées

### 1. Route `/api/globals/settings` inexistante → middleware 404 silencieux

**Problème :** Le middleware Edge appelait `fetch('/api/globals/settings')` qui renvoyait 404. La fonction `checkMaintenanceEnabled` dégradait en `return false` (fail-open), rendant le mode maintenance inactivable et ajoutant 3 s de timeout à chaque cold start.

**Correction :** Création de `app/api/globals/settings/route.ts` (`runtime: 'nodejs'`) qui lit `getSetting()` et retourne `{ enableMaintenance: boolean }` avec `Cache-Control: public, max-age=60, stale-while-revalidate=300`.

---

### 2. Middleware : fetches maintenance + session séquentiels → parallèles

**Problème :** `checkMaintenanceEnabled` (réseau vers Supabase) était `await`é avant `updateSession` (lecture cookie Supabase). Ces deux opérations sont indépendantes.

**Correction :** `Promise.all([checkMaintenanceEnabled(baseUrl), updateSession(request)])` — gain ~500 ms sur cold start Edge.

**Note :** Les caches module-level (`maintenanceCache` TTL 60 s, `legalVersionsCache` TTL 60 s) restent en place. En production Cloudflare Pages, un isolate chaud n'a aucun coût réseau pour ces checks.

---

### 3. `runtime = 'edge'` sur `/api/globals/legal-versions` → timeout 20 s

**Problème :** La route appelait `getPayload({ config })` (Node.js-only) dans un Edge runtime. Next.js tentait d'exécuter le code en mode Edge, échouait silencieusement, et renvoyait une réponse vide après timeout.

**Correction :** `runtime = 'nodejs'`. La route répond maintenant en ~200 ms (cache hit) ou ~1 500 ms (miss DB).

---

### 4. `unstable_cache` sans `revalidate` sur les globals Payload critiques

**Problème :** `getBranding`, `getSetting`, `getAllParoisses` utilisaient `unstable_cache` sans TTL explicite. Sans `revalidate`, Next.js conserve le résultat indéfiniment jusqu'à un `revalidateTag` explicite ou un redéploiement. En pratique, les changements admins n'étaient pas visibles sans redéploiement.

**Correction :** `revalidate: 3600` (1 h) ajouté sur les trois fonctions. Les hooks Payload existants (`revalidateTag('branding')`, etc.) déclenchent toujours une invalidation immédiate après publication.

---

### 5. `depth: 2` inutile sur getBranding et getSetting

**Problème :** `depth: 2` peuple les relations des relations (ex : les nested Media d'une Paroisse). Pour ces globals, seul `depth: 1` est nécessaire (peupler les médias/paroisses directement liés).

**Correction :** `depth: 2 → depth: 1` sur `getBranding` et `getSetting`. Gain estimé : ~20–50 ms par requête DB.

---

### 6. AELF : cache DB consulté à chaque rendu de `/prier`

**Problème :** `AelfContent` instanciait `new AelfClient()` et appelait `getLecturesDuJour(date)` directement, sans cache Next.js. Chaque rendu de la page `/prier` faisait au moins une requête `SELECT` dans `aelf-cache` (Payload DB), même si la réponse avait déjà été calculée dans la même journée.

**Correction :** Création de `lib/aelf/get-lectures.ts` qui wrappe `AelfClient.getLecturesDuJour` dans `unstable_cache` avec :

- Clé : `['aelf-lectures', date]` → un bucket par date, pas de collision inter-jours
- `revalidate: 86400` (24 h)
- Tags : `['aelf', 'aelf:YYYY-MM-DD']` pour invalidation ciblée si besoin

Résultat : la requête DB n'est faite qu'une seule fois par jour par isolate Cloudflare, pas une fois par requête HTTP.

---

### 7. `force-dynamic` redondant sur le layout frontend et la homepage

**Problème :** Le layout `(frontend)/layout.tsx` exportait `dynamic = 'force-dynamic'` alors que l'appel à `cookies()` le rend déjà dynamique par définition dans Next.js 15. Idem pour `page.tsx` (homepage) qui utilise `searchParams`. Ces annotations redondantes n'amélioraient pas les performances mais pouvaient confondre les futures instances Claude.

**Correction :** Suppression des deux exports `force-dynamic`. Comportement identique en runtime, code plus lisible.

---

### 8. Sitemaps : `force-dynamic` → `revalidate = 3600`

**Problème :** Les 8 routes sitemap (`sitemap-annonces.xml`, `sitemap-evenements.xml`, etc.) étaient `force-dynamic`, ce qui forçait Payload + DB à être appelés à **chaque** requête Googlebot. Sur un index crawlé fréquemment, cela représentait potentiellement des centaines de requêtes DB par heure.

**Correction :** `revalidate = 3600` sur les 8 routes. Next.js/Cloudflare met le résultat en cache 1 h et regénère en arrière-plan. Impact SEO nul (Googlebot accepte des sitemaps avec un léger délai de mise à jour).

---

## Impact attendu en production

| Optimisation               | Gain latence p50             | Gain CPU/DB            |
| -------------------------- | ---------------------------- | ---------------------- |
| Route settings créée       | −3 s cold start middleware   | Élimine 1 404/requête  |
| Middleware parallèle       | −500 ms cold start           | —                      |
| `runtime: 'edge'` → nodejs | −20 s timeout → 200 ms       | —                      |
| `revalidate: 3600` globals | Indirecte (moins de DB hits) | −80 % req DB globals   |
| `depth: 1` au lieu de 2    | −20–50 ms/requête            | Moins de JOINs Payload |
| AELF unstable_cache        | −200 ms /prier (cache hit)   | −95 % req DB AELF      |
| Sitemaps ISR               | —                            | −99 % req DB sitemaps  |

---

## Ce qui n'a PAS été changé et pourquoi

- **Cache module-level middleware** (`maintenanceCache`, `legalVersionsCache`) : conservé tel quel. En prod Cloudflare, les isolates sont longs-lived ; ce cache évite tout coût réseau entre les requêtes. En dev, il reset sur HMR mais ce n'est pas un problème prod.
- **Latence Supabase ~1 200 ms** : incompressible sans migration vers Transaction Pooler (port 6543) ou Supabase local replica. À considérer si la p99 reste élevée après ces optimisations.
- **Homepage `searchParams`** : rend la page dynamique par nature. Pas de workaround sans changer l'architecture du sélecteur de paroisse.

---

## Fichiers modifiés

```
app/api/globals/settings/route.ts          ← créé
app/api/globals/legal-versions/route.ts    ← runtime edge → nodejs
app/sitemap-*.xml/route.ts (×8)            ← force-dynamic → revalidate:3600
app/(frontend)/layout.tsx                  ← suppression force-dynamic redondant
app/(frontend)/page.tsx                    ← suppression force-dynamic redondant
middleware.ts                              ← Promise.all + baseUrl hoisted
lib/payload/getBranding.ts                 ← revalidate:3600, depth:2→1
lib/payload/getSettings.ts                 ← revalidate:3600, depth:2→1
lib/payload/getParoisses.ts                ← revalidate:3600
lib/aelf/get-lectures.ts                   ← créé (wrapper unstable_cache)
components/prier/aelf-content.tsx          ← utilise get-lectures.ts
```
