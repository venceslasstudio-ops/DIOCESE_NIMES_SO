# ADR-040 — Endpoint feuille edge runtime + ETag Supabase

## Contexte

Story 8.3 : exposer publiquement les feuilles paroissiales PDF (générées en story 8.1/8.2) via une URL stable, rapide, et cacheable.

## Problème

Comment servir les PDF stockés dans Supabase Storage de manière :

- **Rapide** (< 100 ms cache hit, < 400 ms cache miss)
- **Scalable** (50 → 5 000 téléchargements/semaine sans surcoût Supabase)
- **Versionnable** (`?week=2026-W20`)
- **SEO-friendly** (URL canonique, `noindex` sur le PDF)
- **Sécurisée** (rate limit, CORS, ETag)

## Options considérées

### Option A — Proxy edge direct vers Supabase Storage (Stratégie A)

L'endpoint edge (`runtime = 'edge'`) fait un `HEAD` puis `GET` vers Supabase Storage public URL. L'ETag natif Supabase est relayé tel quel.

**Avantages :**

- Ultra-rapide (zero compute, juste un proxy)
- Pas d'accès Payload nécessaire (edge-safe)
- ETag natif = zero overhead
- Pas d'aller-retour interne

**Inconvénients :**

- Couplage à la convention de chemin Supabase (`feuilles/<slug>/<week>.pdf`)
- Si la structure de stockage change, l'endpoint doit changer

### Option B — API interne Node + edge proxy (Stratégie B)

Un endpoint Node `/api/internal/feuille-meta/<slug>/<week>` lit Payload et retourne `{ storageKey, contentHash, byteSize }`. L'edge appelle cet endpoint interne, puis Supabase.

**Avantages :**

- Source de vérité = collection Payload (pas de convention de chemin)
- `contentHash` SHA-256 plus robuste que l'ETag MD5 Supabase

**Inconvénients :**

- Aller-retour supplémentaire (latence ×2)
- Dépendance Node runtime pour l'API interne
- Complexité inutile pour un simple proxy

## Décision

**Stratégie A** — proxy edge direct vers Supabase Storage.

Justification :

1. **KISS** : la feuille est un artefact immuable une fois généré. La convention de chemin (`feuilles/<slug>/<week>.pdf`) est suffisamment stable.
2. **Performance** : suppression d'un hop réseau interne. Cache hit edge < 100 ms.
3. **Simplicité opérationnelle** : un seul endpoint, un seul runtime, un seul code path.
4. **ETag** : l'ETag MD5 de Supabase est acceptable pour du cache HTTP. Le `contentHash` SHA-256 reste utilisé en audit (collection `feuilles-paroissiales`).

## Conséquences

- La convention de chemin Supabase est un **contrat public**.
- Tout changement de bucket/key nécessite une mise à jour synchrone de `regenerate.ts` et du endpoint.
- L'endpoint ne peut pas lister les semaines historiques (besoin Payload) — cette fonctionnalité est hors-périmètre de cette story.

## Références

- Story 8.1 (génération PDF)
- Story 8.2 (régénération + stockage)
- `app/api/feuille/[paroisse]/route.ts`
- `lib/feuille-paroissiale/regenerate.ts`
