# ADR-039 : Régénération automatique de la feuille paroissiale — debounce, hooks et cron

## Contexte

Story 8.2 — La feuille paroissiale (PDF) doit rester à jour automatiquement lorsque les données sources changent (annonces, événements, horaires, intentions, vie de paroisse). L'environnement est Cloudflare Pages (stateless) + Payload CMS sur Node.js.

## Exigences

1. **Réactivité** : un changement de donnée source doit être reflété dans le PDF sans intervention manuelle.
2. **Non-régression** : ne pas saturer le CPU/storage avec une régénération à chaque frappe clavier.
3. **Statelessness** : pas de Map() ou de SetTimeout() fiables entre invocations sur Cloudflare.
4. **Déterminisme** : pas de régénération inutile si le contenu n'a pas changé (hash).
5. **Observabilité** : audit trail des régénérations.

## Options considérées

### Option A : Queue in-memory (Map + setTimeout) côté Payload

- **Pros** : simple, pas d'infrastructure externe.
- **Cons** : perdue à chaque cold-start Cloudflare Pages. Inacceptable pour la fiabilité.

### Option B : Queue Redis / BullMQ

- **Pros** : persistante, fiable, retry natif.
- **Cons** : infrastructure supplémentaire, coût, complexité ops. Overkill pour 5 paroisses × 1 PDF/semaine.

### Option C : Hooks Payload afterChange + debounce in-memory + cron fallback

- **Pros** :
  - Réactivité immédiate pendant les sessions actives (hooks).
  - Debounce absorbe les rafales d'édition.
  - Cron couvre les cold-starts et les changements manqués.
  - Pas d'infra externe.
- **Cons** :
  - Debounce in-memory peut être perdu entre invocations (mitigé par le cron).
  - Un seul worker peut accumuler plusieurs tâches (mais gérable, volume faible).

### Option D : Génération synchrone dans le hook beforeChange

- **Pros** : atomique, pas de queue.
- **Cons** : bloque le save utilisateur, temps de génération ~200-400 ms. Interdit par les specs.

## Décision

**Option C retenue** : `afterChange` hooks sur les 5 collections sources + debounce in-memory + cron fallback quotidien + lundi 6h.

## Justification

1. **Volume très faible** : 5 paroisses × 1 PDF/semaine = 5 fichiers. Même avec 10 régénérations/semaine par paroisse, c'est négligeable.
2. **Cloudflare Pages stateless** : le debounce in-memory est un _best-effort_. Le cron (2×/jour) garantit la cohérence.
3. **Pas de infra externe** : évite Redis/BullMQ pour un usage < 50 req/jour.
4. **Non-bloquant** : `afterChange` est fire-and-forget ; le save utilisateur n'est pas ralenti.
5. **Déduplication par hash** : `contentHash` SHA-256 du PDF évite les uploads inutiles.

## Architecture

```
Collections sources
  Annonces ─────┐
  Evenements ───┤
  Paroisses ────┼──► afterChange hook ──► enqueueFeuilleRegeneration()
  Intentions ───┤         (fire-and-forget)
  VieParoisse ──┘
                        │
                        ▼
              ┌─────────────────────┐
              │  Map(slug+week)     │  (stateless, best-effort)
              │  debounce 45s       │
              └─────────────────────┘
                        │
                        ▼
              ┌─────────────────────┐
              │ regenerateFeuille() │  (lock + generate + upload + upsert)
              └─────────────────────┘
                        │
              ┌─────────┴───────────┐
              ▼                     ▼
      Supabase Storage        Payload Collection
      (bucket public)         (feuilles-paroissiales)
              │
              ▼
      Cron fallback (lundi 6h + quotidien 3h)
      ► Régénère si > 24h sans update
```

## Spécifications techniques

### Debounce

- Durée : `FEUILLE_DEBOUNCE_MS` (défaut 45 000 ms).
- Timer non-reset : évite la famine si des éditions continues arrivent.
- Coalescing : `triggerDocId` = dernier document, `source` = premier trigger.

### Lock

- `Map<string, Promise>` en mémoire (slug + weekIsoLabel).
- Évite les race conditions si 2 hooks déclenchent simultanément.

### Déduplication

- `contentHash` SHA-256 du buffer PDF comparé à l'enregistrement existant.
- Skip upload + upsert si identique (sauf `force=true`).

### Audit

- Écriture dans `AuditLogs` à chaque régénération effective.
- `actor = 'system'` pour hooks/cron, `'manual'` pour trigger admin.

### Rate limit (trigger manuel)

- `checkKVRateLimit` (Cloudflare KV) : 1 req / 10 s / utilisateur.

## Tradeoffs acceptés

- **Debounce in-memory non persistant** : mitigé par le cron fallback (2×/jour).
- **Pas de retry automatique** : le cron couvre les échecs transitoires. Les échecs critiques (bug generate-pdf) nécessitent une intervention manuelle.
- **Upload Supabase synchrone** : le service `regenerateFeuille` attend la fin de l'upload. Acceptable car le volume est minime.

## Conséquences

- Nouvelle collection `feuilles-paroissiales` (payload-types.ts à régénérer).
- Bucket Supabase `feuilles-paroissiales` à créer (public read, service_role write).
- Variables d'environnement : `FEUILLE_DEBOUNCE_MS` (optionnel).
- Wrangler.toml : 2 cron triggers supplémentaires.
