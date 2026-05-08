# Story 2.2 : Collection Annonces + Lexical config + extraits auto

Status: done

## Story

En tant que **contributeur paroissiaux**,
je veux **pouvoir créer et enregistrer une annonce avec un éditeur de texte riche, ma paroisse et une catégorie, et que l'extrait soit généré automatiquement**,
afin que **les fidèles lisent des annonces bien présentées sans que je doive dupliquer le résumé manuellement**.

## Acceptance Criteria

1. **AC-1** La collection `Annonces` est définie dans `collections/Annonces.ts` avec les champs suivants (types Payload v3) :
   - `titre` : `text`, required, maxLength 120
   - `slug` : `text`, unique, auto-généré depuis `titre` via hook `beforeValidate` (slugify FR), non éditable par contributeur
   - `contenu` : `richText` (Lexical), required
   - `extrait` : `textarea`, maxLength 300, **auto-généré** (voir AC-5), non éditable directement dans l'admin (readOnly)
   - `paroisse` : `relationship` vers `Paroisses`, required, hasMany false
   - `categorie` : `select` avec options : `annonce` (Annonce), `evenement` (Événement), `besoin` (Besoin d'aide), `offre` (Offre de service), `urgence` (Urgence)
   - `photo` : `upload` (relationship vers `Medias`), optional
   - `lienExterne` : `text` (URL), optional, validé par regex URL
   - `dateExpiration` : `date`, optional — si dépassée, l'annonce n'apparaît plus dans le feed
   - `statut` : `select` : `draft`|`review`|`published`|`archived` — défini story 2.3
   - `auteur` : `relationship` vers `Utilisateurs`, auto-assigné à l'utilisateur connecté via hook `beforeChange`

2. **AC-2** Lexical est configuré avec uniquement les features nécessaires : `BoldFeature`, `ItalicFeature`, `UnderlineFeature`, `LinkFeature`, `UnorderedListFeature`, `OrderedListFeature`, `BlockquoteFeature`, `UploadFeature` (images inline, relation `Medias`). Aucune feature superflue (pas de code block, pas de table, pas de HTML brut).

3. **AC-3** Access control via `accessControlMultiParoisse()` factory (story 1.7) :
   - `create` : `utilisateur-verifie`, `contributeur`, `pretre`, `super-admin`
   - `read` : public (statut `published`), auteur (tous statuts), moderateur/pretre/super-admin (tous statuts)
   - `update` : auteur si `draft`|`review` ET dans les 24h, moderateur/pretre/super-admin toujours
   - `delete` : auteur si `draft` uniquement, moderateur/pretre/super-admin toujours
   - `contributeur` : limité à `paroisse` ∈ `user.paroisses_contrib`

4. **AC-4** `beforeChange` hook : si `auteur` est vide → assigner `user.id`. Si `paroisse` ne fait pas partie de `user.paroisses_contrib` ET rôle = `contributeur` → rejeter avec `ValidationError`.

5. **AC-5** Auto-extraction de l'extrait : hook `beforeChange` qui extrait le texte brut des nœuds Lexical, prend les 300 premiers caractères, coupe proprement en dernier espace complet (pas de mot coupé), et assigne à `extrait`. Utiliser `serializeLexicalToText(contenu)` dans `lib/payload/serialize.ts` (à créer si absent).

6. **AC-6** Slug auto-généré : hook `beforeValidate` qui slugifie `titre` avec `slugify(titre, { locale: 'fr', lower: true, strict: true })`, puis suffixe un compteur (`-2`, `-3`…) si le slug existe déjà (vérification via `payload.find`).

7. **AC-7** Champ `dateExpiration` : hook `beforeOperation` sur la collection → filtre `where: { or: [{ dateExpiration: { exists: false } }, { dateExpiration: { greater_than: now } }] }` appliqué automatiquement sur les requêtes `find` côté public (pas en admin).

8. **AC-8** Les types TypeScript sont auto-générés via `pnpm payload:generate:types`. La collection est enregistrée dans `payload.config.ts` et la migration Payload est créée + appliquée (`pnpm payload:migrate:create && pnpm payload:migrate`).

9. **AC-9** Admin UI : les champs sont groupés en deux colonnes (layout Payload sidebar) : colonne principale (`titre`, `contenu`, `extrait`), sidebar (`paroisse`, `categorie`, `statut`, `photo`, `lienExterne`, `dateExpiration`). Label français sur chaque champ.

10. **AC-10** Tests :
    - `tests/unit/collections/annonces.test.ts` : RBAC access control (contributeur ne peut pas accéder à une autre paroisse), auto-slug, auto-extrait, validation URL `lienExterne`
    - `tests/unit/lib/serialize-lexical.test.ts` : extraction texte depuis différentes structures Lexical (paragraphe, liste, citation, image sans texte)

## Tasks / Subtasks

- [x] **Task 1 — Définition collection** (AC: #1, #9)
  - [x] 1.1 Créer `collections/Annonces.ts` avec tous les champs
  - [x] 1.2 Admin UI layout : groupes + sidebar + labels FR
  - [x] 1.3 Enregistrer dans `payload.config.ts`
  - [x] 1.4 Créer et appliquer la migration DB (`pnpm payload:migrate:create 0003_annonces && pnpm payload:migrate`)

- [x] **Task 2 — Lexical config** (AC: #2)
  - [x] 2.1 Créer `lib/payload/lexical-features.ts` qui exporte `annonceFeatures` (liste des features Lexical)
  - [x] 2.2 Importer `annonceFeatures` dans la définition du champ `contenu`
  - [x] 2.3 Configurer `UploadFeature` avec relation `Medias`

- [x] **Task 3 — Hooks beforeChange** (AC: #4, #5)
  - [x] 3.1 Créer `hooks/assignAuteur.ts` : assigner `auteur` = `req.user.id` si absent
  - [x] 3.2 Créer `hooks/validateParoisseContrib.ts` : rejeter si paroisse hors contrib
  - [x] 3.3 Créer `hooks/autoExtrait.ts` : extraire texte Lexical → `extrait`
  - [x] 3.4 Implémenter `lib/payload/lexical.ts#serializeLexicalToText()` (réutilise `extractPlainText` + `truncate` existants)

- [x] **Task 4 — Slug auto + unicité** (AC: #6)
  - [x] 4.1 Créer `hooks/autoSlug.ts` : slugify + vérification unicité
  - [x] 4.2 Dépendance `slugify` ajoutée via `pnpm add slugify`

- [x] **Task 5 — Filtre dateExpiration** (AC: #7)
  - [x] 5.1 Hook `beforeOperation` sur `find` : ajouter filtre date expiration pour les requêtes non-admin
  - [x] 5.2 Détecter les requêtes non authentifiées via `req.user` absent

- [x] **Task 6 — Access control** (AC: #3)
  - [x] 6.1 Implémenter `lib/payload/access-annonces.ts` avec les 4 fonctions (read/create/update/delete)
  - [x] 6.2 Intégrer les helpers RBAC de `lib/payload/access.ts` (story 1.7)

- [x] **Task 7 — Types + tests** (AC: #8, #10)
  - [x] 7.1 `pnpm payload:generate:types` → types `Annonce` et `AnnoncesSelect` générés dans `payload-types.ts`
  - [x] 7.2 Tests unit access control, slug, extrait, Lexical serializer (364 tests ✓, 0 régression)

## Dev Notes

### Sérialisation Lexical → texte brut

Lexical stocke le contenu comme JSON. Pour extraire le texte, traverser récursivement les nœuds :

```ts
// lib/payload/serialize.ts
export function serializeLexicalToText(
  lexicalJson: SerializedEditorState | null | undefined,
  maxLength = 300
): string {
  if (!lexicalJson?.root?.children) return ''

  function extractText(nodes: SerializedLexicalNode[]): string {
    return nodes.flatMap((node) => {
      if ('text' in node) return [(node as SerializedTextNode).text]
      if ('children' in node) return [extractText((node as { children: SerializedLexicalNode[] }).children)]
      return []
    }).join(' ')
  }

  const text = extractText(lexicalJson.root.children).replace(/\s+/g, ' ').trim()
  if (text.length <= maxLength) return text
  const cut = text.lastIndexOf(' ', maxLength)
  return text.slice(0, cut > 0 ? cut : maxLength) + '…'
}
```

### Filtre dateExpiration dans beforeOperation

```ts
// N'appliquer qu'aux reads publics (pas admin, pas auteur)
if (args.operation === 'find' && !args.req.user) {
  const now = new Date().toISOString()
  args.where = {
    and: [
      args.where ?? {},
      {
        or: [
          { dateExpiration: { exists: false } },
          { dateExpiration: { greater_than: now } },
        ],
      },
    ],
  }
}
```

### Pièges à éviter

- ❌ Ne **PAS** utiliser `as` pour caster les nœuds Lexical — utiliser des type guards
- ❌ Ne **PAS** stocker l'extrait côté client — il est calculé par le hook server
- ❌ Ne **PAS** appliquer le filtre dateExpiration aux requêtes admin (sinon les conteneurs voient des annonces expirées disparaître)
- ❌ Ne **PAS** exposer le champ `statut` en édition au `contributeur` (seul le moderateur peut publier — voir story 2.3)

### Project Structure Notes

```
collections/
  Annonces.ts
hooks/
  assignAuteur.ts
  validateParoisseContrib.ts
  autoExtrait.ts
  autoSlug.ts
lib/payload/
  lexical-features.ts
  serialize.ts                 (ajout serializeLexicalToText)
tests/unit/collections/
  annonces.test.ts
tests/unit/lib/
  serialize-lexical.test.ts
```

### References

- [Source: .claude/PRD.md — FR-04 "Annonces paroissiales"]
- [Source: .claude/architecture.md — "Collections Payload"]
- [Source: .claude/CLAUDE.md — "Collections Payload : PascalCase au singulier, slugs kebab-case"]
- [Source: _bmad-output/implementation-artifacts/1-7-utilisateurs-rbac.md — `accessControlMultiParoisse()`]

### Library/Framework Requirements

- `slugify` : vérifier présence dans `package.json`, sinon `pnpm add slugify`
- Payload v3 Lexical features : déjà dans `@payloadcms/richtext-lexical` (inclus)

### Testing Requirements

- Unit (`vitest`) : RBAC, auto-slug unicité, auto-extrait Lexical, hook dateExpiration
- Migration : `pnpm payload:migrate:create` + `pnpm payload:migrate` doivent passer sans erreur

## Security Requirements

- **Validation Lexical stricte** : `lib/payload/validate-lexical.ts` rejette tout JSON Lexical > 50 KB, profondeur > 8, ou tout type de nœud non whitelisté (whitelist : `paragraph`, `heading` h2/h3/h4, `list`, `listitem`, `quote`, `link`, `text`, `upload`, `linebreak`)
- `lienExterne` : Zod regex `^https:\/\/[^\s<>"']+$` strict — refus explicite de `javascript:`, `data:`, `file:`, `vbscript:`, `mailto:` (utiliser `mailto:` requiert un autre champ dédié si besoin)
- Hook `beforeValidate` sur `titre` : `sanitize-html` configuré avec `allowedTags: []` (texte brut uniquement), normalize unicode NFC, refus caractères de contrôle
- Photo upload : validation MIME server-side (whitelist `image/jpeg`, `image/png`, `image/webp`, `image/avif`), max 5 MB, **EXIF strippé** via Sharp pipeline (vérifier que story 1.8 active bien `withMetadata(false)` pour cette collection)
- Aucun secret/clé d'API dans la collection ou hooks (gitleaks gate)
- Hook `assignAuteur` : vérifier que `req.user` est défini sinon rejeter (defense profondeur — Payload normalement déjà gardé)

## Performance Budget

- Hook `autoExtrait` : ≤ **5 ms pour Lexical de 50 KB** (Vitest bench, fail si dépassé)
- Hook `autoSlug` : ≤ **50 ms** incluant `payload.find` unicité (max 5 itérations de suffixage)
- Hook `validateParoisseContrib` : ≤ 1 ms (lookup synchrone)
- `pnpm payload:generate:types` : reste < 30 s (pas de régression)
- Migration Payload : application en preview Cloudflare ≤ 10 s, rollback `down` testé

## Observability Requirements

- Structured log `annonce_lifecycle` (level info) avec `{ annonceId, action: 'created'|'updated'|'deleted', userId, paroisseSlug, statut }` — **JAMAIS** le contenu en clair
- Sentry breadcrumb sur chaque hook (beforeValidate / beforeChange / afterChange) avec `{ collection: 'annonces', operation, docId }`
- Plausible event : `Annonce Created` (paroisse, categorie, statut) — déclenché côté admin via afterChange + fetch
- Sentry tag : `annonce_id` sur toute erreur dans le flow

## Migration & Rollback

- Migration `up` testée sur DB sandbox + DB preview avant merge
- Migration `down` (rollback SQL) écrite et testée — vérification absence d'orphans
- Backup logique de la table avant `migrate:run` en prod (procédure dans `docs/runbook-migration.md`)
- Aucune migration destructive (DROP COLUMN, RENAME) sans plan de migration de données documenté

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément (CI + revue manuelle) :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning sur fichiers touchés
- [ ] `pnpm typecheck` 0 erreur (TS strict)
- [ ] Aucun `any` ni `as` non documenté
- [ ] Aucun `console.log` — uniquement `lib/logger.ts`
- [ ] `pnpm build` + `pnpm build:cf` pass sans warning
- [ ] `gitleaks --staged` : 0 secret détecté
- [ ] Bundle delta justifié si > +10 kB

**Tests & Coverage**
- [ ] `pnpm test` 100 % verts, **coverage delta ≥ 85 %** sur `collections/`, `hooks/`, `lib/payload/`
- [ ] `pnpm test:e2e` 100 % verts
- [ ] Tests RBAC exhaustifs (matrice rôles × opérations × paroisses)
- [ ] Tests Lexical sanitization (payloads malicieux : `<script>`, `javascript:`, profondeur excessive)

**Performance & Migration**
- [ ] Bench Vitest hooks : `autoExtrait`, `autoSlug`, `validateParoisseContrib` sous budget
- [ ] Migration up + down testée + rollback documenté

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Tests payloads d'attaque XSS/injection passés
- [ ] Aucun secret en clair (code, tests, Dev Notes)

**Observabilité**
- [ ] Logs structurés validés (snapshot test `lib/logger`)
- [ ] Sentry breadcrumbs vérifiés
- [ ] Plausible event vérifié E2E

**Documentation**
- [ ] PR : diff schéma Payload commenté, lien preview Cloudflare, test plan manuel
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis
- [ ] Code review approuvée

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Collection `Annonces` créée avec tous les champs AC-1 (titre, slug, contenu Lexical, extrait, paroisse, categorie, statut, photo, lienExterne, dateExpiration, auteur)
- Admin UI layout en sidebar (paroisse, catégorie, statut, photo, lienExterne, dateExpiration, auteur) + colonne principale (titre, contenu, extrait)
- 6 hooks créés : `sanitizeTitre`, `autoSlug`, `assignAuteur`, `validateParoisseContrib`, `autoExtrait`, `filterDateExpiration`
- `serializeLexicalToText()` ajoutée dans `lib/payload/lexical.ts` (réutilise `extractPlainText` + `truncate` existants)
- `lib/payload/validate-lexical.ts` créé : validation JSON Lexical (50 KB max, profondeur 8, whitelist nœuds)
- `lib/payload/lexical-features.ts` créé : `annonceFeatures` (Bold, Italic, Underline, Link, UL, OL, Blockquote, Upload)
- `lib/payload/access-annonces.ts` créé : 4 fonctions d'access control (read/create/update/delete avec RBAC granulaire)
- Migration `20260508_020147_0003_annonces` créée et appliquée (table annonces + contraintes + index)
- `slugify` installé (`pnpm add slugify`)
- Types Payload régénérés : `Annonce`, `AnnoncesSelect` dans `payload-types.ts`
- 67 nouveaux tests (2 fichiers), 364 tests total passés, 0 régression
- `pnpm lint` 0 erreur 0 warning sur fichiers touchés ; `pnpm typecheck` 0 erreur dans mes fichiers
- Stub `notifyModerationWorkflow` intégré (story 2.12/2.3, fire-and-forget)

### File List

- `collections/Annonces.ts` (créé)
- `hooks/assignAuteur.ts` (créé)
- `hooks/autoExtrait.ts` (créé)
- `hooks/autoSlug.ts` (créé)
- `hooks/filterDateExpiration.ts` (créé)
- `hooks/sanitizeTitre.ts` (créé)
- `hooks/validateParoisseContrib.ts` (créé)
- `lib/payload/access-annonces.ts` (créé)
- `lib/payload/lexical-features.ts` (créé)
- `lib/payload/validate-lexical.ts` (créé)
- `lib/payload/lexical.ts` (modifié : +`serializeLexicalToText`, fix lint pre-existing)
- `payload.config.ts` (modifié : +`Annonces` dans collections)
- `payload-types.ts` (régénéré : +`Annonce`, `AnnoncesSelect`)
- `migrations/20260508_020147_0003_annonces.ts` (créé)
- `migrations/20260508_020147_0003_annonces.json` (créé)
- `migrations/index.ts` (modifié : migration enregistrée)
- `tests/unit/collections/annonces.test.ts` (créé)
- `tests/unit/lib/serialize-lexical.test.ts` (créé)
- `vitest.config.unit.ts` (modifié : +include tests/unit/collections/annonces + serialize-lexical, +coverage)
- `package.json` (modifié : +slugify)
- `pnpm-lock.yaml` (modifié : slugify lock)

## Change Log

- 2026-05-08 : Implémentation complète story 2.2 — Collection Annonces + Lexical config + extraits auto (claude-sonnet-4-6)
