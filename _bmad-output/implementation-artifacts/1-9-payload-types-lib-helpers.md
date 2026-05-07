# Story 1.9 : Generate Payload types + lib helpers

Status: ready-for-dev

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

- [ ] **Task 1 — Auto-régénération types** (AC: #1, #9)
  - [ ] 1.1 Créer `scripts/regenerate-payload-types.sh` (POSIX shell) qui run `pnpm payload:generate:types` et stage le diff
  - [ ] 1.2 Étendre `lint-staged` config : si `collections/**` ou `globals/**` ou `payload.config.ts` change → run script + git add `payload-types.ts`
  - [ ] 1.3 Pre-commit verif : si `payload-types.ts` est en diff sans run préalable, block

- [ ] **Task 2 — getPayloadHMR** (AC: #2)
  - [ ] 2.1 Créer `lib/payload/getPayloadHMR.ts`
  - [ ] 2.2 Pattern :
    ```ts
    import config from '@/payload.config'
    import { getPayloadHMR as gp } from '@payloadcms/next/utilities'
    export const getPayload = () => gp({ config })
    ```

- [ ] **Task 3 — serialize** (AC: #3)
  - [ ] 3.1 Créer `lib/payload/serialize.ts`
  - [ ] 3.2 Fonction récursive type-safe : Date → ISO, Buffer → base64, undefined → null (RSC ne sérialise pas undefined par défaut)
  - [ ] 3.3 Tests unitaires (placeholder)

- [ ] **Task 4 — lexical helpers** (AC: #4)
  - [ ] 4.1 Créer `lib/payload/lexical.ts`
  - [ ] 4.2 `pnpm add @payloadcms/richtext-lexical` (déjà installé story 1.3)
  - [ ] 4.3 Implémenter `serializeLexicalToHtml` via `convertSlateToLexical` ou serializer custom
  - [ ] 4.4 `extractPlainText` (parcours arbre, concat texte)
  - [ ] 4.5 `truncate` qui coupe sur fin de mot, retourne `… ` à la fin
  - [ ] 4.6 Tests : 5 cas (vide, simple, formaté, image, lien)

- [ ] **Task 5 — paginate** (AC: #5)
  - [ ] 5.1 Créer `lib/payload/paginate.ts`
  - [ ] 5.2 Cursor = `createdAt + id` (composite, stable)
  - [ ] 5.3 Type `PaginatedResult<T> = { docs: T[], nextCursor: string | null, hasMore: boolean }`

- [ ] **Task 6 — where helpers** (AC: #6)
  - [ ] 6.1 Créer `lib/payload/where.ts`
  - [ ] 6.2 Exporter les helpers `byParoisse`, `notArchived`, `published`, `byAuteur`, `byCategorie`
  - [ ] 6.3 Tests unitaires (placeholder)

- [ ] **Task 7 — types utilities** (AC: #7)
  - [ ] 7.1 Créer `lib/payload/types.ts`
  - [ ] 7.2 Réexports + utilities

- [ ] **Task 8 — cache helpers** (AC: #8)
  - [ ] 8.1 Créer `lib/payload/cache.ts`
  - [ ] 8.2 `cacheTag(collection: string, identifier?: string)` retourne string conventionnel
  - [ ] 8.3 `revalidateCollection(collection)` utilise `revalidateTag`

- [ ] **Task 9 — Doc + démo** (AC: #11, #12)
  - [ ] 9.1 Créer `docs/lib/payload.md` avec exemples
  - [ ] 9.2 Créer `app/(frontend)/_design-system/data-fetch/page.tsx` (Server Component) qui appelle `getPayload`, charge paroisses, serialize, passe en prop à un Client Component fictif
  - [ ] 9.3 Vérifier 0 erreur Next.js de sérialisation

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
### Debug Log References
### Completion Notes List
### File List
