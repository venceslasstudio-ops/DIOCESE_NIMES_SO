# lib/payload — Helpers Payload CMS

Centralise l'accès à la Local API Payload et les utilitaires de données partagés par tous les Server Components et route handlers.

---

## `getPayloadHMR` — Singleton Payload

```ts
import { getPayload } from '@/lib/payload'

const payload = await getPayload()
const result = await payload.find({ collection: 'paroisses', limit: 10 })
```

⚠️ Server-only. Ne jamais appeler dans un Client Component.

---

## `serializeForClient` — Sérialisation Server → Client

Next.js refuse `Date`, `Buffer`, `undefined` en props RSC. Ce helper les normalise.

```ts
import { getPayload, serializeForClient } from '@/lib/payload'

// Server Component
const payload = await getPayload()
const { docs } = await payload.find({ collection: 'paroisses' })
const paroisses = serializeForClient(docs) // Date → ISO string, etc.

return <ParoisseList paroisses={paroisses} /> // Client Component
```

---

## `lexical` — Richtext Lexical

```ts
import { serializeLexicalToHtml, extractPlainText, truncate } from '@/lib/payload'

const html = serializeLexicalToHtml(doc.contenu)       // HTML sanitized (DOMPurify)
const text = extractPlainText(doc.contenu)             // texte brut
const extrait = truncate(text, 160)                    // coupe sur fin de mot + '… '
```

---

## `paginate` — Pagination cursor-based

Wrapper autour de `payload.find` — cursor composite `createdAt__id` stable.

```ts
import { getPayload, paginate } from '@/lib/payload'

const payload = await getPayload()
const { docs, nextCursor, hasMore } = await paginate(payload, 'annonces', {
  limit: 20,
  cursor: searchParams.cursor,
  where: { _status: { equals: 'published' } },
})
```

---

## `where` — Helpers de filtres

```ts
import { where } from '@/lib/payload'

const filter = where.and(
  where.byParoisse('bethleem'),
  where.published(),
  where.notArchived(),
)
```

Helpers disponibles : `byParoisse`, `byParoisses`, `notArchived`, `published`, `byAuteur`, `byCategorie`, `and`.

**Note** : `byParoisse`/`byParoisses` utilisent la dot-notation Payload v3
`'paroisses.slug': { in: [...] }` pour filtrer sur les champs de relation.
Cette syntaxe est documentée dans la Local API Payload v3 ; à valider lors
du smoke test story 1.18.

---

## `cache` — Tags de cache Next.js

Convention : `collection` (liste) | `collection:slug` (détail).

```ts
import { cacheTag, collectionTags, revalidateCollection } from '@/lib/payload'

// Dans un fetch cacheé — toujours utiliser collectionTags (pas cacheTag seul)
// pour que revalidateCollection fonctionne (cf. limitation ci-dessous).
const tags = collectionTags('paroisses', 'bethleem')
// → ['paroisses', 'paroisses:bethleem']

// Dans un hook Payload afterChange
revalidateCollection('paroisses', doc.slug)
```

**Limitation** : Next.js `revalidateTag` ne supporte pas les wildcards.
`revalidateCollection('paroisses')` invalide uniquement le tag bare `paroisses`,
pas les tags `paroisses:bethleem`, `paroisses:nde`, etc.
→ Les callers **doivent** utiliser `collectionTags()` (qui retourne les deux tags)
sur leurs caches pour que l'invalidation fonctionne.

---

## `types` — Aliases de types Payload

```ts
import type { Paroisse, Utilisateur, Media, Maybe } from '@/lib/payload'

const paroisse: Maybe<Paroisse> = null
```

Types disponibles : `Paroisse`, `Utilisateur`, `Media`, `Settings`, `Branding`, `LegalText`, `Maybe<T>`, `WithDepth<T, D>`, `CollectionSlug`, `GlobalSlug`.
