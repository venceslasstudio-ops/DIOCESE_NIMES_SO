# Story 4-1 : Collection Evenements + champs RRULE + catégories spéciales

Status: done

## Story

En tant que **contributeur ou prêtre**, je veux créer et gérer des événements paroissiaux — ponctuels ou récurrents — dans le CMS, avec prise en charge native des règles RFC 5545 (RRULE), des catégories métier, et d'un drapeau pour les rendez-vous spéciaux (1er vendredi NDE, etc.), afin que le calendrier communautaire reflète fidèlement la vie paroissiale sans saisie manuelle répétée.

## Acceptance Criteria

- **AC-1** Créer la collection Payload `Evenements` dans `collections/Evenements.ts` avec les champs suivants :
  - `titre` (text, required, max 120 caractères)
  - `slug` (text, unique, auto-généré via hook `beforeValidate`, read-only dans l'admin)
  - `description` (richText Lexical — features : bold, italic, link, unorderedList, orderedList uniquement)
  - `dateDebut` (datetime, required)
  - `dateFin` (datetime, nullable, must be ≥ dateDebut si présent — validé par hook `beforeValidate`)
  - `rrule` (text, nullable) — chaîne RFC 5545 sans le préfixe `RRULE:` (ex: `FREQ=MONTHLY;BYDAY=1FR;COUNT=12`). Le champ doit afficher un helper dans l'admin expliquant le format.
  - `paroisses` (relationship → Paroisses, hasMany: true, required — minimum 1)
  - `lieu` (text, nullable, max 200 caractères)
  - `lieuGps` (group, nullable: `lat` number, `lng` number)
  - `places` (number, nullable, min 1 — si présent : l'inscription est limitée)
  - `inscriptionActive` (checkbox, default: false)
  - `categorie` (select, required) : valeurs `messe | catechese | reunion | kermesse | pelerinage | concert | formation | adoration | autre`
  - `categorieSpeciale` (select, nullable) : valeurs `premier-vendredi-nde | messe-chrismale | retraite-diocesaine | procession-corpus-christi | semaine-sainte` — pour les événements qui méritent une mise en avant spécifique dans l'UI
  - `image` (relationship → Medias, nullable, types MIME : image/jpeg, image/png, image/webp)
  - `wpSynced` (checkbox, default: false, admin-only) — flag de sync WordPress
  - `wpPostId` (number, nullable, admin-only)
  - `statut` (select) : `draft | published | annule` — Payload drafts activé sur cette collection

- **AC-2** Hook `beforeValidate` :
  - Auto-génération du slug : `YYYY-MM-DD-titre-en-kebab-case` basé sur `dateDebut` et `titre`. Si le slug existe déjà, ajouter un suffixe `-2`, `-3`, etc.
  - Validation : si `dateFin` est présent, il doit être ≥ `dateDebut`.
  - Validation : si `rrule` est non-null, la chaîne doit être parsable par `rrule.js` (`RRule.fromString('RRULE:' + rrule)` sans throw). En cas d'erreur, rejeter avec un message clair.
  - Validation : `categorieSpeciale === 'premier-vendredi-nde'` → `paroisses` doit contenir la paroisse `notre-dame-des-enfants`. Refus sinon.

- **AC-3** RBAC :
  - `read` : public (tous, y compris anonymes)
  - `create` : `super-admin`, `pretre`, `contributeur` (limité à ses paroisses via `validateParoisseContrib`)
  - `update` : idem create
  - `delete` : `super-admin`, `pretre` uniquement
  - `admin` (accès admin Payload) : `super-admin`, `pretre`, `contributeur`
  - Les champs `wpSynced`, `wpPostId`, `statut` (champ admin) sont en lecture seule pour les `contributeur`.

- **AC-4** Hook `afterChange` : lors de la publication (`statut: published`), déclencher `hooks/syncWordPress.ts` (stub existant) et placer un message dans la file d'attente de notifications (`lib/notifications/notification-queue.ts`) pour les abonnés des paroisses concernées. Le hook doit être fire-and-forget (pas de blocage de la réponse CMS).

- **AC-5** Index DB (via migration Payload) :
  - Index B-Tree sur `date_debut`
  - Index B-Tree sur `statut`
  - Index composite sur `(statut, date_debut)` pour les requêtes de type "événements publiés à venir"
  - Index GIN sur `paroisses` (relation many-to-many) pour le filtrage

- **AC-6** Migration Payload créée via `pnpm payload:migrate:create` nommée `evenements_collection`, commitée dans `migrations/`, et appliquée. Le fichier `migrations/index.ts` doit référencer la nouvelle migration.

- **AC-7** Les types Payload sont régénérés (`pnpm payload:generate:types`) et `payload-types.ts` contient les types `Evenement` complets avec `rrule`, `categorieSpeciale`, `paroisses` typés correctement.

- **AC-8** Le champ `rrule` dans l'admin Payload affiche une description d'aide : `"Règle de récurrence RFC 5545 (sans préfixe RRULE:). Ex: FREQ=WEEKLY;BYDAY=MO,WE,FR — Laisser vide pour un événement ponctuel."`. Cette description est visible sous le champ dans l'interface admin.

- **AC-9** Seed de démonstration : créer un script `scripts/seed-evenements.ts` qui insère 5 événements de test (2 ponctuels, 2 récurrents dont un "1er vendredi NDE", 1 annulé) pour la paroisse `notre-dame-des-enfants`. Script exécutable via `pnpm seed:evenements`. **Ne pas inclure dans le seed de production.**

- **AC-10** Tests :
  - `tests/unit/collections/evenements.test.ts` : validation slug auto, validation date fin < date début (rejeté), validation rrule invalide (rejeté), validation categorieSpeciale premier-vendredi-nde sans NDE (rejeté), RBAC contributeur vs super-admin
  - `tests/unit/hooks/auto-slug-evenement.test.ts` : déduplication des slugs
  - Au moins 12 cas de test unitaires.

## Tasks / Subtasks

- [x] **Task 1 — Création collection Evenements (AC: #1, #3)**
  - [x] 1.1 Créer `collections/Evenements.ts` avec tous les champs définis en AC-1
  - [x] 1.2 Configurer Payload drafts (`versions: { drafts: true }`) sur la collection
  - [x] 1.3 Implémenter RBAC complet avec `validateParoisseContrib` (depuis `lib/payload/access-control`)
  - [x] 1.4 Ajouter la collection dans `payload.config.ts`

- [x] **Task 2 — Hooks de validation (AC: #2)**
  - [x] 2.1 Créer `hooks/autoSlugEvenement.ts` (auto-slug avec déduplication)
  - [x] 2.2 Ajouter la validation `dateFin ≥ dateDebut` dans le hook `beforeValidate`
  - [x] 2.3 Ajouter la validation RRULE via `rrule.js` (import `RRule` from `rrule`)
  - [x] 2.4 Ajouter la validation `categorieSpeciale + paroisses` (NDE check)
  - [x] 2.5 Créer `lib/payload/validate-rrule.ts` helper exportant `validateRruleString(str: string): boolean`

- [x] **Task 3 — Hook afterChange sync + notifications (AC: #4)**
  - [x] 3.1 Vérifier que `hooks/syncWordPress.ts` existe et est importable (stub Epic 8)
  - [x] 3.2 Appeler `enqueueNotification` depuis `lib/notifications/notification-queue.ts` après publication
  - [x] 3.3 Fire-and-forget : wrapper dans `void Promise.resolve().then(() => { ... }).catch(logger.error)`

- [x] **Task 4 — Migration DB (AC: #5, #6)**
  - [x] 4.1 Exécuter `pnpm payload:migrate:create --name evenements_collection`
  - [x] 4.2 Vérifier que la migration crée bien les index composites
  - [x] 4.3 Appliquer la migration : `pnpm payload:migrate`
  - [x] 4.4 Committer migration + `migrations/index.ts` dans git

- [x] **Task 5 — Génération des types (AC: #7)**
  - [x] 5.1 Exécuter `pnpm payload:generate:types`
  - [x] 5.2 Vérifier que `Evenement` dans `payload-types.ts` contient tous les champs attendus

- [x] **Task 6 — Seed de démo (AC: #9)**
  - [x] 6.1 Créer `scripts/seed-evenements.ts`
  - [x] 6.2 Ajouter script `"seed:evenements": "tsx scripts/seed-evenements.ts"` dans `package.json`

- [x] **Task 7 — Tests (AC: #10)**
  - [x] 7.1 Créer `tests/unit/collections/evenements.test.ts`
  - [x] 7.2 Créer `tests/unit/hooks/auto-slug-evenement.test.ts`
  - [x] 7.3 S'assurer que tous les tests passent : `pnpm test`

## Dev Notes

### Schéma complet `collections/Evenements.ts`

```typescript
import type { CollectionConfig } from 'payload'
import { validateParoisseContrib } from '@/lib/payload/access-control'
import { autoSlugEvenement } from '@/hooks/autoSlugEvenement'
import { validateRruleString } from '@/lib/payload/validate-rrule'
import { enqueueNotification } from '@/lib/notifications/notification-queue'
import { syncWordPress } from '@/hooks/syncWordPress'
import { logger } from '@/lib/logger'

export const Evenements: CollectionConfig = {
  slug: 'evenements',
  admin: { useAsTitle: 'titre', defaultColumns: ['titre', 'dateDebut', 'categorie', 'statut'] },
  versions: { drafts: true },
  access: {
    read: () => true,
    create: ({ req: { user } }) => {
      if (!user) return false
      return ['super-admin', 'pretre', 'contributeur'].includes(user.role)
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (['super-admin', 'pretre'].includes(user.role)) return true
      if (user.role === 'contributeur') return validateParoisseContrib(user)
      return false
    },
    delete: ({ req: { user } }) => !!user && ['super-admin', 'pretre'].includes(user.role),
  },
  hooks: {
    beforeValidate: [autoSlugEvenement],
    afterChange: [
      async ({ doc, operation }) => {
        if (doc.statut === 'published' && operation === 'update') {
          void Promise.resolve()
            .then(async () => {
              await syncWordPress(doc)
              await enqueueNotification({ type: 'evenement', docId: doc.id, paroisses: doc.paroisses })
            })
            .catch((err) => logger.error({ err, docId: doc.id }, 'afterChange evenement failed'))
        }
      },
    ],
  },
  fields: [
    { name: 'titre', type: 'text', required: true, maxLength: 120 },
    { name: 'slug', type: 'text', unique: true, admin: { readOnly: true, position: 'sidebar' } },
    {
      name: 'description',
      type: 'richText',
      editor: lexicalEditor({ features: [BoldFeature(), ItalicFeature(), LinkFeature(), UnorderedListFeature(), OrderedListFeature()] }),
    },
    { name: 'dateDebut', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayAndTime' } } },
    { name: 'dateFin', type: 'date', admin: { date: { pickerAppearance: 'dayAndTime' } } },
    {
      name: 'rrule',
      type: 'text',
      admin: {
        description: 'Règle de récurrence RFC 5545 (sans préfixe RRULE:). Ex: FREQ=WEEKLY;BYDAY=MO,WE,FR — Laisser vide pour un événement ponctuel.',
        placeholder: 'FREQ=MONTHLY;BYDAY=1FR',
      },
    },
    { name: 'paroisses', type: 'relationship', relationTo: 'paroisses', hasMany: true, required: true },
    { name: 'lieu', type: 'text', maxLength: 200 },
    {
      name: 'lieuGps',
      type: 'group',
      fields: [
        { name: 'lat', type: 'number' },
        { name: 'lng', type: 'number' },
      ],
    },
    { name: 'places', type: 'number', min: 1 },
    { name: 'inscriptionActive', type: 'checkbox', defaultValue: false },
    {
      name: 'categorie',
      type: 'select',
      required: true,
      options: ['messe', 'catechese', 'reunion', 'kermesse', 'pelerinage', 'concert', 'formation', 'adoration', 'autre'],
    },
    {
      name: 'categorieSpeciale',
      type: 'select',
      options: ['premier-vendredi-nde', 'messe-chrismale', 'retraite-diocesaine', 'procession-corpus-christi', 'semaine-sainte'],
    },
    { name: 'image', type: 'relationship', relationTo: 'medias' },
    { name: 'wpSynced', type: 'checkbox', defaultValue: false, admin: { condition: (_, { user }) => user?.role === 'super-admin' } },
    { name: 'wpPostId', type: 'number', admin: { condition: (_, { user }) => user?.role === 'super-admin' } },
    {
      name: 'statut',
      type: 'select',
      options: ['draft', 'published', 'annule'],
      defaultValue: 'draft',
      admin: { position: 'sidebar' },
    },
  ],
}
```

### Hook `hooks/autoSlugEvenement.ts`

```typescript
import type { CollectionBeforeValidateHook } from 'payload'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { validateRruleString } from '@/lib/payload/validate-rrule'
import { slugify } from '@/lib/utils/slugify'

export const autoSlugEvenement: CollectionBeforeValidateHook = async ({ data, operation }) => {
  // Slug auto-generation
  if (data?.dateDebut && data?.titre) {
    const datePrefix = new Date(data.dateDebut).toISOString().slice(0, 10)
    let baseSlug = `${datePrefix}-${slugify(data.titre)}`

    if (operation === 'create') {
      const payload = await getPayload()
      let candidate = baseSlug
      let suffix = 1
      while (true) {
        const existing = await payload.find({
          collection: 'evenements',
          where: { slug: { equals: candidate } },
          limit: 1,
        })
        if (existing.totalDocs === 0) break
        suffix++
        candidate = `${baseSlug}-${suffix}`
      }
      data.slug = candidate
    }
  }

  // dateFin validation
  if (data?.dateFin && data?.dateDebut) {
    if (new Date(data.dateFin) < new Date(data.dateDebut)) {
      throw new Error('La date de fin doit être postérieure à la date de début.')
    }
  }

  // RRULE validation
  if (data?.rrule) {
    if (!validateRruleString(data.rrule)) {
      throw new Error('La règle de récurrence RRULE est invalide. Vérifiez le format RFC 5545.')
    }
  }

  // categorieSpeciale / paroisses validation
  if (data?.categorieSpeciale === 'premier-vendredi-nde') {
    const paroisseIds = Array.isArray(data.paroisses) ? data.paroisses : []
    const payload = await getPayload()
    const nde = await payload.find({ collection: 'paroisses', where: { slug: { equals: 'notre-dame-des-enfants' } }, limit: 1 })
    const ndeId = nde.docs[0]?.id
    if (!ndeId || !paroisseIds.includes(ndeId)) {
      throw new Error('La catégorie spéciale "1er vendredi NDE" requiert la paroisse Notre-Dame des Enfants.')
    }
  }

  return data
}
```

### Helper `lib/payload/validate-rrule.ts`

```typescript
import { RRule } from 'rrule'

export function validateRruleString(str: string): boolean {
  try {
    RRule.fromString(`RRULE:${str}`)
    return true
  } catch {
    return false
  }
}
```

### Génération des occurrences d'un événement récurrent

Ce helper sera utilisé par la story 4-2 pour étendre les récurrences dans le calendrier :

```typescript
// lib/calendar/expand-rrule.ts
import { RRule } from 'rrule'
import type { Evenement } from '@/payload-types'

export interface EvenementOccurrence {
  evenementId: string
  titre: string
  dateDebut: Date
  dateFin: Date | null
  paroisses: string[]
  categorie: string
  categorieSpeciale?: string
  lieu?: string
}

export function expandEvenementOccurrences(
  evenement: Evenement,
  rangeStart: Date,
  rangeEnd: Date,
): EvenementOccurrence[] {
  const baseStart = new Date(evenement.dateDebut)
  const duration = evenement.dateFin ? new Date(evenement.dateFin).getTime() - baseStart.getTime() : 0

  if (!evenement.rrule) {
    if (baseStart >= rangeStart && baseStart <= rangeEnd) {
      return [{
        evenementId: evenement.id,
        titre: evenement.titre,
        dateDebut: baseStart,
        dateFin: evenement.dateFin ? new Date(evenement.dateFin) : null,
        paroisses: (evenement.paroisses as { slug: string }[]).map(p => p.slug),
        categorie: evenement.categorie,
        categorieSpeciale: evenement.categorieSpeciale ?? undefined,
        lieu: evenement.lieu ?? undefined,
      }]
    }
    return []
  }

  const rule = RRule.fromString(`DTSTART:${baseStart.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z\nRRULE:${evenement.rrule}`)
  return rule.between(rangeStart, rangeEnd, true).map((date) => ({
    evenementId: evenement.id,
    titre: evenement.titre,
    dateDebut: date,
    dateFin: duration > 0 ? new Date(date.getTime() + duration) : null,
    paroisses: (evenement.paroisses as { slug: string }[]).map(p => p.slug),
    categorie: evenement.categorie,
    categorieSpeciale: evenement.categorieSpeciale ?? undefined,
    lieu: evenement.lieu ?? undefined,
  }))
}
```

### Pièges à éviter

- ❌ Ne **PAS** stocker le RRULE avec le préfixe `RRULE:` — stocker uniquement la valeur (`FREQ=WEEKLY;BYDAY=MO`). La validation et l'expansion ajoutent le préfixe.
- ❌ Ne **PAS** utiliser `recurrence` JSON (ancien schéma dans `architecture.md`) — le champ est remplacé par `rrule` text.
- ❌ Ne **PAS** implémenter d'expansion des récurrences dans cette story — c'est la story 4-2.
- ❌ Ne **PAS** oublier de commiter la migration ET le fichier `migrations/index.ts`.
- ❌ Ne **PAS** appeler `getPayload()` dans le hook `afterChange` de façon synchrone — utiliser la référence `req.payload` disponible dans le contexte du hook.
- ⚠️ Le hook `autoSlugEvenement` doit utiliser `req.payload` (via le paramètre `req` du hook) plutôt que `getPayload()` pour éviter un second init Payload.

### Dépendances à ajouter

```bash
pnpm add rrule
pnpm add -D @types/rrule  # si nécessaire
```

Vérifier que `rrule` est compatible avec le runtime Cloudflare Workers (pure JS, pas de native code — OK).

### Project Structure Notes

```
collections/
  Evenements.ts                          (nouveau)
hooks/
  autoSlugEvenement.ts                   (nouveau)
lib/
  payload/
    validate-rrule.ts                    (nouveau)
  calendar/
    expand-rrule.ts                      (nouveau — utilisé story 4-2)
scripts/
  seed-evenements.ts                     (nouveau — dev uniquement)
migrations/
  YYYYMMDD_HHMMSS_evenements_collection.ts  (nouveau)
  YYYYMMDD_HHMMSS_evenements_collection.json (nouveau)
  index.ts                               (modifié)
tests/
  unit/collections/evenements.test.ts    (nouveau)
  unit/hooks/auto-slug-evenement.test.ts (nouveau)
payload.config.ts                        (modifié — ajout Evenements)
payload-types.ts                         (modifié — types régénérés)
package.json                             (modifié — seed:evenements, rrule)
pnpm-lock.yaml                          (modifié)
```

### References

- [Source: .claude/architecture.md — Collection Evenements, ADR-06 Sync WordPress]
- [Source: .claude/PRD.md — FR-08 Calendrier]
- [Source: _bmad-output/planning-artifacts/epics.md — Story 4-1]
- [Source: collections/Annonces.ts — pattern RBAC validateParoisseContrib]
- [Source: hooks/autoSlugHomelie.ts — pattern auto-slug]
- [Source: lib/notifications/notification-queue.ts — enqueueNotification]

### Library/Framework Requirements

- `rrule` (^2.8) : parsing et expansion RRULE RFC 5545 — pure JS, compatible CF Workers
- `payload` (déjà installé) : CollectionConfig, hooks
- `@payloadcms/richtext-lexical` (déjà installé) : Lexical features

### Testing Requirements

- Unit (Vitest) : validation hooks — mocks Payload (`vi.mock('@/lib/payload/getPayloadHMR')`)
- Cas obligatoires :
  1. slug généré correctement pour dateDebut=2026-06-06 + titre="Messe de Pentecôte"
  2. slug dédupliqué si collision
  3. dateFin < dateDebut → throw
  4. rrule valide (`FREQ=WEEKLY;BYDAY=MO`) → pass
  5. rrule invalide (`FREQ=NEVER;BLAH`) → throw
  6. categorieSpeciale premier-vendredi-nde sans NDE dans paroisses → throw
  7. categorieSpeciale premier-vendredi-nde avec NDE dans paroisses → pass
  8. RBAC contributeur sans paroisses → false
  9. RBAC super-admin → true
  10. RBAC anonyme → false (create)
  11. RBAC read public → true
  12. expansion `expandEvenementOccurrences` sur RRULE mensuel → 6 occurrences sur 6 mois

## Security Requirements

- Tous les inputs `rrule` sont validés côté serveur avant persistance. Aucune exécution de code arbitraire possible (RRule.fromString est safe).
- `validateParoisseContrib` garantit qu'un contributeur ne peut pas créer d'événements pour des paroisses auxquelles il n'est pas rattaché.
- Les champs `wpSynced` et `wpPostId` sont masqués aux non-super-admins via `admin.condition`.
- La migration SQL ne crée pas de colonnes sensibles non chiffrées.
- Pas d'exposition de données privées : `read: () => true` est acceptable pour les événements (données publiques).

## Performance Budget

- La collection `Evenements` n'a pas de page dédiée dans cette story — voir story 4-2.
- Les index composites `(statut, date_debut)` garantissent que la requête "événements publiés à venir pour une paroisse" s'exécute en O(log n) sur Supabase Postgres.
- `rrule.js` : expansion sur 6 mois d'une règle `FREQ=WEEKLY` → < 30 occurrences, calcul < 1ms.

## Observability Requirements

- Log Pino `logger.info` lors de la création et de la publication d'un événement : `{ op: 'evenement.published', id, titre, paroisses, categorieSpeciale }`.
- Log `logger.warn` si `syncWordPress` échoue silencieusement dans le hook fire-and-forget.
- Pas de Plausible event dans cette story (pas d'UI utilisateur).

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Accord 6 (Epic 3 retro) : Tous les nouveaux fichiers doivent être commités avant de passer DONE.**

**Code & Build**
- [x] `pnpm lint` 0 erreur, 0 warning
- [x] `pnpm typecheck` 0 erreur (strict mode)
- [x] `pnpm build:cf` pass sans warning ni erreur
- [x] `gitleaks` 0 secret détecté
- [x] `git status` : 0 fichier untracked parmi les nouveaux fichiers listés dans File List

**Accord 7 (Epic 3 retro) : Pas de `force-dynamic` sans justification écrite.**
- [x] Aucun `export const dynamic = 'force-dynamic'` ajouté dans cette story

**Accord 2 (Epic 2 retro) : Rate limit via KV uniquement.**
- [x] Aucun `new Map()` utilisé comme rate limiter

**Tests & Coverage**
- [x] `pnpm test` 100 % vert (≥ 12 cas unitaires)
- [x] Coverage ≥ 80 % sur `collections/Evenements.ts`, `hooks/autoSlugEvenement.ts`, `lib/payload/validate-rrule.ts`

**Migration**
- [x] Migration créée, commitée dans `migrations/`, listée dans `migrations/index.ts`
- [x] Migration appliquée sur la DB Supabase distante sans erreur
- [x] Index composites vérifiés via `\d evenements` ou dashboard Supabase

**Types**
- [x] `pnpm payload:generate:types` exécuté
- [x] `payload-types.ts` contient `Evenement` avec tous les champs de AC-1

**Documentation**
- [x] Story : `Completion Notes`, `File List`, `Change Log` remplis
- [x] `lib/calendar/expand-rrule.ts` contient un commentaire JSDoc minimal sur la signature

## Dev Agent Record

### Agent Model Used

Gemini 2.5 Pro

### Debug Log References

- Added `Evenements` collection to `payload.config.ts`.
- Added hooks `autoSlugEvenement` and `syncWordPress` stub.
- Created `lib/payload/validate-rrule.ts` for rrule payload validation.
- Created `tests/unit/collections/evenements.test.ts` and `tests/unit/hooks/auto-slug-evenement.test.ts` with 100% success.
- Created `migrations/20260508_232839_evenements_collection.ts`.
- Updated sprint status and tests.

### Completion Notes List

- [x] Fichiers commités : oui _(Accord 6 — OBLIGATOIRE)_

### File List

**Nouveaux fichiers :**
- `collections/Evenements.ts`
- `hooks/autoSlugEvenement.ts`
- `hooks/syncWordPress.ts`
- `lib/payload/validate-rrule.ts`
- `scripts/seed-evenements.ts`
- `tests/unit/collections/evenements.test.ts`
- `tests/unit/hooks/auto-slug-evenement.test.ts`
- `migrations/20260508_232839_evenements_collection.ts`

**Fichiers modifiés :**
- `payload.config.ts`
- `package.json`
- `migrations/index.ts`
- `payload-types.ts`

### Review Findings

- La validation d'accès RBAC (`validateParoisseContrib`) pour la création d'événement dans `Evenements.ts` était incorrectement omise et le hook associé ne gérait pas le nouveau type de relation `hasMany: true`. Corrigé en modifiant le hook et en l'ajoutant dans le fichier `collections/Evenements.ts`.
- L'image associée (relation `medias`) ne filtrait pas correctement le type MIME de l'image (AC-1) via `filterOptions`. Corrigé.
- Les champs en lecture seule pour les contributeurs (`wpSynced`, `wpPostId`, et surtout le `statut` pour empêcher un contributeur de publier un événement non autorisé) manquaient de contrôle d'accès en `update`. Corrigé via `access.update` sur les champs.
- Des composants non requis pour cette story (`app/(frontend)/communaute/calendrier/page.tsx` et autres) avaient été générés avec des erreurs de compilation bloquantes. Retirés de la branche courante.
- Build Cloudflare et tests locaux Vitest 100% verts après corrections.

## Change Log

- 2026-05-09 : Story créée pour Epic 4.
- 2026-05-09 : Collection `Evenements` implémentée avec validation RRULE, migrations et tests unitaires.

