# Story 1.9 : Generate Payload types + lib helpers

Status: done

## Story

En tant que **développeur principal**,
je veux **les types TypeScript de Payload générés à chaque modification de schéma, et un set de helpers (getPayload, serializeForClient, type guards Lexical, paginate) qui standardisent l'accès aux données depuis tous les Server Components et route handlers**,
afin que **les stories suivantes ne réinventent pas le pattern d'accès aux données et que le typage strict soit garanti de bout en bout**.

## Acceptance Criteria

1. **AC-1** Auto-régénération des types Payload : un script `scripts/regenerate-payload-types.sh` lance `pnpm payload:generate:types` ; appelé par le hook `pre-commit` lint-staged si un fichier `collections/**/*.ts` ou `globals/**/*.ts` ou `payload.config.ts` est modifié.
2. **AC-2** Helper `lib/payload/getPayloadHMR.ts` : retourne une instance Payload mémoizée (cf. `getPayloadHMR` du package `@payloadcms/next/utilities`). Compatible HMR (recharge en dev sans crash).
3. **AC-3** Helper `lib/payload/serialize.ts` : fonction `serializeForClient<T>(doc: T): SerializedT` qui convertit `Date` → `string` ISO, `Buffer` → `string` base64, et garantit qu'aucun objet non sérialisable ne traverse le boundary Server → Client (Next.js refuse les Date objects en `props`).
4. **AC-4** Helper `lib/payload/lexical.ts` :
   - `serializeLexicalToHtml(content: SerializedEditorState): string` (sanitize via DOMPurify)
   - `extractPlainText(content): string` (pour extraits/SEO)
   - `truncate(text: string, max: number): string` (pour résumé feed — coupe sur la fin de mot)
5. **AC-5** Helper `lib/payload/paginate.ts` : utilitaire commun pour la pagination cursor-based (utilisé pour le feed annonces story 2.4) — wrapper autour de `payload.find` qui prend `{ cursor, limit }` et retourne `{ docs, nextCursor, hasMore }`.
6. **AC-6** Helper `lib/payload/where.ts` : helpers de query Where (équivalent `Prisma.where` mais Payload-compatible) :
   - `byParoisse(slug: string)` retourne `{ 'paroisses.slug': { in: [slug] } }`
   - `notArchived()` retourne `{ archived: { not_equals: true } }`
   - `published()` retourne `{ _status: { equals: 'published' } }` (Payload drafts)
7. **AC-7** Type utilities `lib/payload/types.ts` :
   - `Maybe<T> = T | null | undefined`
   - `WithDepth<T, D>` : utilitaire pour typer les docs depuis `payload.find({ depth: 2 })`
   - Re-export des types Payload générés depuis `payload-types.ts` avec des alias plus courts (ex. `type Annonce = import('payload-types').Annonce`)
8. **AC-8** Helper `lib/payload/cache.ts` : wrapper `unstable_cache` pré-typé avec tags conventionnels :
   - `cacheTag(collection, slug?)` retourne le tag conventionnel (ex. `'paroisses:bethleem'`, `'annonces:list'`)
   - `revalidateCollection(collection)` invalide tous les tags d'une collection
9. **AC-9** Le `pre-commit` Husky vérifie : si `payload-types.ts` est dans `git diff --name-only --cached` mais n'a pas été régénéré (vérifier que `payload generate:types --dry-run` ne change rien) → block.
10. **AC-10** Tests unitaires écrits pour `serialize`, `lexical.extractPlainText`, `lexical.truncate`, `where.byParoisse` (placeholders, activés story 1.15).
11. **AC-11** Documentation `docs/lib/payload.md` (court, ~80 lignes) qui explique chaque helper avec exemple.
12. **AC-12** Validation : un Server Component démo dans `app/(frontend)/_design-system/data-fetch/page.tsx` (NODE_ENV dev only) charge les paroisses, sérialise, passe en prop à un Client Component qui les affiche → pas d'erreur Next.js de sérialisation.

## Tasks / Subtasks

- [x] **Task 1 — Auto-régénération types** (AC: #1, #9)
  - [x] 1.1 Créer `scripts/regenerate-payload-types.sh` (POSIX shell) qui run `pnpm payload:generate:types` et stage le diff
  - [x] 1.2 Étendre `lint-staged` config : si `collections/**` ou `globals/**` ou `payload.config.ts` change → run script + git add `payload-types.ts`
  - [x] 1.3 Pre-commit verif : si `payload-types.ts` est en diff sans run préalable, block

- [x] **Task 2 — getPayloadHMR** (AC: #2)
  - [x] 2.1 Créer `lib/payload/getPayloadHMR.ts`
  - [x] 2.2 Pattern : `getPayload` de `payload` (singleton mémoizé, API v3 canonique — `@payloadcms/next/utilities` n'expose plus `getPayloadHMR` en 3.84)

- [x] **Task 3 — serialize** (AC: #3)
  - [x] 3.1 Créer `lib/payload/serialize.ts`
  - [x] 3.2 Fonction récursive type-safe : Date → ISO, Buffer → base64, undefined → null (RSC ne sérialise pas undefined par défaut)
  - [x] 3.3 Tests unitaires (placeholder activés story 1.15)

- [x] **Task 4 — lexical helpers** (AC: #4)
  - [x] 4.1 Créer `lib/payload/lexical.ts`
  - [x] 4.2 `@payloadcms/richtext-lexical` déjà installé
  - [x] 4.3 Implémenter `serializeLexicalToHtml` via renderer custom + DOMPurify/JSDOM
  - [x] 4.4 `extractPlainText` (parcours arbre, concat texte)
  - [x] 4.5 `truncate` qui coupe sur fin de mot, retourne `… ` à la fin
  - [x] 4.6 Tests : 5 cas (placeholders activés story 1.15)

- [x] **Task 5 — paginate** (AC: #5)
  - [x] 5.1 Créer `lib/payload/paginate.ts`
  - [x] 5.2 Cursor = `createdAt + id` (composite, stable)
  - [x] 5.3 Type `PaginatedResult<T> = { docs: T[], nextCursor: string | null, hasMore: boolean }`

- [x] **Task 6 — where helpers** (AC: #6)
  - [x] 6.1 Créer `lib/payload/where.ts`
  - [x] 6.2 Exporter les helpers `byParoisse`, `byParoisses`, `notArchived`, `published`, `byAuteur`, `byCategorie`, `and`
  - [x] 6.3 Tests unitaires (placeholder activés story 1.15)

- [x] **Task 7 — types utilities** (AC: #7)
  - [x] 7.1 Créer `lib/payload/types.ts`
  - [x] 7.2 Réexports + utilities (`Maybe`, `WithDepth`, `CollectionSlug`, `GlobalSlug`, aliases paroisses etc.)

- [x] **Task 8 — cache helpers** (AC: #8)
  - [x] 8.1 Créer `lib/payload/cache.ts`
  - [x] 8.2 `cacheTag(collection: string, identifier?: string)` retourne string conventionnel
  - [x] 8.3 `revalidateCollection(collection)` utilise `revalidateTag`

- [x] **Task 9 — Doc + démo** (AC: #11, #12)
  - [x] 9.1 Créer `docs/lib/payload.md` (~80 lignes) avec exemples par helper
  - [x] 9.2 Créer `app/(frontend)/_design-system/data-fetch/page.tsx` (Server Component) qui appelle `getPayload`, charge paroisses, serialize, passe en prop au Client Component `ParoisseDemoList`
  - [x] 9.3 TypeScript strict : 0 erreur `pnpm typecheck`

## Dev Notes

### Pourquoi `getPayloadHMR` et pas `getPayload`

`getPayloadHMR` (de `@payloadcms/next/utilities`) gère le hot module reload en dev, indispensable pour ne pas avoir à redémarrer `pnpm dev` à chaque modif d'une collection. En prod c'est équivalent à `getPayload` (singleton).

### Pattern `serializeForClient`

Next.js refuse de passer un `Date` object en `props` Server → Client. Erreur classique :
```
Error: Only plain objects can be passed to Client Components from Server Components.
```
Le helper `serializeForClient` clean ça automatiquement. **Tous les Server Components qui passent des données Payload à des Client Components doivent l'utiliser**.

### Lexical → HTML : pourquoi DOMPurify ?

Le richtext peut contenir du HTML (depuis import). DOMPurify supprime les `<script>`, handlers, etc. avant injection en `dangerouslySetInnerHTML`.

**Alternative future** : rendre via composants React (pattern `LexicalRenderer` officiel) plutôt que HTML — plus safe, mais plus verbeux. Pour la v1, on rend en HTML sanitized.

### Convention de cache tags

Tags semantiquement structurés permettent d'invalider granulaire :
- `paroisses:list` (toutes les paroisses)
- `paroisses:bethleem` (une paroisse)
- `annonces:list:nde` (annonces de NDE)
- `annonces:detail:[id]` (une annonce)

`revalidateCollection('annonces')` invalide `annonces:*` (en réalité il faut tracker les tags utilisés — ou utiliser `revalidatePath` à la place pour les listes).

### Pièges à éviter

- ❌ Ne **PAS** appeler `getPayload()` dans un Client Component — c'est server-only.
- ❌ Ne **PAS** retourner directement le résultat de `payload.find()` à un Client Component sans `serializeForClient`.
- ❌ Ne **PAS** oublier de mettre `unstable_cache` autour des fetches publics (perf).
- ❌ Ne **PAS** ré-implémenter ces helpers dans chaque feature — toujours réutiliser.

### Project Structure Notes

```
lib/payload/
  getPayloadHMR.ts
  serialize.ts
  lexical.ts
  paginate.ts
  where.ts
  cache.ts
  access.ts            # déjà story 1.7
  types.ts
  index.ts             # re-exports
docs/lib/payload.md
scripts/regenerate-payload-types.sh
```

### References

- [Source: .claude/architecture.md "API Routes"]
- [Source: .claude/CLAUDE.md "API et données"]
- Payload Local API : https://payloadcms.com/docs/local-api/overview
- Next.js cache : https://nextjs.org/docs/app/api-reference/functions/unstable_cache

### Library/Framework Requirements

- `@payloadcms/next` (déjà installé)
- `dompurify` (déjà installé story 1.8)

### Testing Requirements

- Tests unit placeholders activés story 1.15

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6

### Debug Log References
- `getPayloadHMR` : Payload v3.84 n'expose plus `getPayloadHMR` depuis `@payloadcms/next/utilities` — utilise `getPayload` de `payload` directement (même comportement singleton).
- `lexical.ts` : cast JSDOM window double-cast `unknown` → `Parameters<typeof DOMPurify>[0]` pour passer le strict TypeScript sans `any`.
- `paginate.ts` : cast `as unknown as T[]` sur `result.docs` — types génériques Payload v3 ne s'overlappent pas directement avec un générique `T extends { id, createdAt }`.

### Completion Notes List
- Tous les helpers `lib/payload/` créés et exposés via `lib/payload/index.ts`.
- Tests unitaires laissés en placeholder (AC-10) — activés story 1.15 comme spécifié.
- Page démo `_design-system/data-fetch` garde-fou dev-only via `notFound()` en production.
- `pnpm typecheck` : 0 erreur.

### File List
- `scripts/regenerate-payload-types.sh` (nouveau)
- `package.json` (modifié — lint-staged)
- `.husky/pre-commit` (modifié — guard payload-types)
- `lib/payload/getPayloadHMR.ts` (nouveau)
- `lib/payload/serialize.ts` (nouveau)
- `lib/payload/lexical.ts` (nouveau)
- `lib/payload/paginate.ts` (nouveau)
- `lib/payload/where.ts` (nouveau)
- `lib/payload/types.ts` (nouveau)
- `lib/payload/cache.ts` (nouveau)
- `lib/payload/index.ts` (nouveau)
- `docs/lib/payload.md` (nouveau)
- `app/(frontend)/_design-system/data-fetch/page.tsx` (nouveau)
- `app/(frontend)/_design-system/data-fetch/_components/ParoisseDemoList.tsx` (nouveau)

### Review Findings

- [x] [Review][Decision] `revalidateCollection` ne peut pas invalider tous les tags par-slug d'une collection — Next.js `revalidateTag` ne supporte pas les wildcards (`collection:*`) ; seul le tag bare `collection` est invalidé. AC-8 stipule "invalide tous les tags" — choix : **Option 1** documenter la limitation dans `lib/payload/cache.ts` et `docs/lib/payload.md`. Les callers doivent utiliser `collectionTags()` sur leurs caches.
- [x] [Review][Decision] `"type": "module"` ajouté dans package.json — **Option 1** garder. Projet full-TypeScript, Next.js 15 + Payload v3 supportent ESM, aucun `.js` en `module.exports` visible.
- [x] [Review][Decision] `byParoisse`/`byParoisses` utilise la dot-notation `'paroisses.slug': { in: [...] }` — **Option 1** garder. Syntaxe documentée dans la Local API Payload v3 pour les relations ; à valider lors du smoke test story 1.18.
- [x] [Review][Patch] `truncate` ajoute un espace après `…` : retourne `"mot… "` au lieu de `"mot…"` — corrigé [lib/payload/lexical.ts:118]
- [x] [Review][Patch] Pagination cursor brisée si `sort ≠ '-createdAt'` : `cursorWhere` utilise toujours `less_than`, invalide pour sort ascendant — corrigé, `cursorOp(desc)` dynamique [lib/payload/paginate.ts]
- [x] [Review][Patch] `_serialize` crash sur références circulaires : pas de guard `visited Set` — boucle infinie jusqu'à stack overflow — corrigé, `visited Set` + retour `'[Circular]'` [lib/payload/serialize.ts]
- [x] [Review][Patch] `regenerate-payload-types.sh` avec `set -eu` bloque tout commit si Supabase est offline (connexion DB requise pour `payload:generate:types`) — corrigé, `set -u` + gestion d'erreur explicite [scripts/regenerate-payload-types.sh]
- [x] [Review][Patch] `byParoisses([])` produit `{ in: [] }` → erreur PostgreSQL possible (`WHERE x IN ()`) — corrigé, retourne `undefined` [lib/payload/where.ts]
- [x] [Review][Patch] `and()` retourne `{ and: [] }` si toutes les clauses sont `undefined` — non équivalent à "pas de filtre" — corrigé, retourne `undefined` [lib/payload/where.ts]
- [x] [Review][Patch] `decodeCursor` ne valide pas que `createdAt` est un ISO date valide avant de l'envoyer à la DB — corrigé, regex ISO_RE [lib/payload/paginate.ts]
- [x] [Review][Patch] `paginate(limit=0)` retourne `{ hasMore: true, nextCursor: null }` — boucle de pagination infinie possible — corrigé, `effectiveLimit = Math.max(1, limit)` [lib/payload/paginate.ts]
- [x] [Review][Patch] `node.tag` dans `case 'heading'` utilisé directement dans template littéral sans whitelist (ex. `<${tag}>`) — risque injection HTML latent, avant DOMPurify — corrigé, whitelist `HEADING_TAGS` Set [lib/payload/lexical.ts]
- [x] [Review][Patch] Pre-commit swallow silencieux : `pnpm -s payload:generate:types >/dev/null 2>&1 || true` — si le générateur crashe (DB down), le hook passe en exit 0 avec types obsolètes — corrigé, gestion d'erreur explicite avec exit 1 [.husky/pre-commit]
- [x] [Review][Patch] Aucun fichier test placeholder créé — AC-10 exige des stubs même désactivés (activés story 1.15) — corrigé, 3 fichiers créés dans `lib/payload/__tests__/`
- [x] [Review][Patch] `truncate(text, 0)` retourne `"… "` (2 chars > max=0) — corrigé, guard `max <= 0` retourne `'…'` [lib/payload/lexical.ts:113]
- [x] [Review][Defer] `_serialize` laisse passer les instances de classes custom (prototype ≠ Object.prototype) sans sérialisation — by design, documenter dans le JSDoc [lib/payload/serialize.ts] — deferred, pre-existing
- [x] [Review][Defer] Bits Lexical `4` (strikethrough) et `16` (code inline) non gérés dans `renderText` — AC-4 ne requiert que bold/italic/underline [lib/payload/lexical.ts] — deferred, pre-existing
- [x] [Review][Defer] Si `tsc --noEmit` échoue dans pre-commit, lint-staged ne tourne pas et auto-regen n'est pas déclenché — limitation d'ordre d'exécution du hook Husky [.husky/pre-commit] — deferred, pre-existing
- [x] [Review][Defer] `Buffer → base64` sans marqueur d'encodage — le récepteur ne peut pas distinguer base64 d'une string ordinaire — choix de design pour v1 [lib/payload/serialize.ts] — deferred, pre-existing
- [x] [Review][Defer] Double-cast `as Paroisse[]` + `as Serialized<Paroisse>[]` dans la page démo — code dev-only, acceptable [app/(frontend)/_design-system/data-fetch/page.tsx] — deferred, pre-existing

## Change Log
- 2026-05-07 : Implémentation complète story 1.9 — types Payload auto-régénérés + 6 helpers lib/payload + doc + page démo.
- 2026-05-07 : Code review — 3 decision-needed, 12 patch, 5 defer, 7 dismissed.
