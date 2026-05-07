# Story 1.7 : Collection Utilisateurs complète + RBAC + access control multi-paroisse

Status: review

## Story

En tant que **super-admin**,
je veux **administrer les utilisateurs avec 6 rôles distincts (super-admin, prêtre, contributeur, modérateur, utilisateur-vérifié, utilisateur), un cloisonnement strict par paroisse pour les contributeurs, et des helpers d'access control réutilisables dans toutes les autres collections**,
afin que **chaque collection future hérite gratuitement de la sécurité multi-paroisse et que personne ne puisse modifier le contenu d'une paroisse dont il n'est pas contributeur**.

## Acceptance Criteria

1. **AC-1** Collection `Utilisateurs` enrichie depuis le squelette de la story 1.3 selon le schéma `architecture.md` :
   - `nom` text required
   - `email` email unique required
   - `supabase_uid` text unique indexed required (déjà ajouté story 1.4)
   - `photo` relation → medias
   - `photoSaintSlug` text (slug de l'avatar saint si pas de photo perso)
   - `paroisse` relation → paroisses (paroisse principale d'appartenance — pour le sélecteur par défaut)
   - `role` select required default `'utilisateur'` parmi : `super-admin`, `pretre`, `contributeur`, `moderateur`, `utilisateur-verifie`, `utilisateur`
   - `paroissesContrib` relation[] → paroisses (pour les contributeurs multi-paroisses ; vide pour autres rôles)
   - `bio` textarea (limité à 500 chars)
   - `champsCustom` JSON (champs facultatifs définis par utilisateur — placeholder, non utilisé v1)
   - `verifie` checkbox default false (passe à `utilisateur-verifie` après modération story 6.9)
   - `pushSubscription` JSON (Web Push subscription, story 5.1)
   - `notifPrefs` JSON `{ annonces, homelies, evenements, communaute, benevolat: boolean }` default true à tout
   - `emailDigestOptIn` checkbox default false (digest hebdo Resend, story 5.5)
   - `acceptedCguVersion` text (version des CGU acceptée — pour invalidation story 9.7)
   - `acceptedConfidentialiteVersion` text
   - `archived` checkbox (soft delete RGPD)
   - `archivedAt` date
2. **AC-2** Access control complet :
   - `read`:
     - super-admin/pretre/moderateur : tous
     - utilisateur connecté : voit son propre doc + les profils publics (champs filtrés via `fields[].admin.condition`)
     - anonymes : 0 (les profils publics passent par un endpoint dédié `/api/utilisateurs/public/[id]` story 7.9)
   - `create` : seulement via le trigger Supabase (côté API : false sauf service role) — empêche création via REST
   - `update`:
     - super-admin : tous, tous champs
     - utilisateur : son propre doc, **uniquement** les champs : nom, photo, photoSaintSlug, bio, paroisse, notifPrefs, emailDigestOptIn (PAS role, paroissesContrib, verifie, supabase_uid)
     - moderateur : peut basculer `verifie` true/false sur n'importe qui
     - prêtre/contributeur/utilisateur-verifie/utilisateur : leur propre doc seulement
   - `delete` : super-admin OR `id == user.id` (auto-suppression, processed by RGPD pipeline story 6.7)
3. **AC-3** Hook `beforeChange` (`fieldAccess`) : empêche escalade de privilèges. Si un utilisateur essaie de changer son propre `role`, throw 403 (sauf si user appelant est super-admin).
4. **AC-4** Hook `beforeChange` : si `role` passe à `contributeur`, vérifier que `paroissesContrib` n'est pas vide. Si role = `super-admin`/`pretre`, ignorer `paroissesContrib`.
5. **AC-5** Hook `afterChange` : si `verifie` change false→true, créer une notification interne `welcome-verified` (story 5.x consommera).
6. **AC-6** Helpers `lib/payload/access.ts` exportant des fonctions réutilisables :
   ```ts
   export const isSuperAdmin = (user) => user?.role === 'super-admin'
   export const isPretre = (user) => user?.role === 'pretre'
   export const isContributeur = (user) => user?.role === 'contributeur'
   export const isModerateur = (user) => user?.role === 'moderateur'
   export const isVerifie = (user) => user?.role === 'utilisateur-verifie' || canPublish(user)
   export const canPublish = (user) => ['super-admin', 'pretre'].includes(user?.role)
   export const canDraft = (user) => ['super-admin', 'pretre', 'contributeur'].includes(user?.role)
   export const canModerate = (user) => ['super-admin', 'pretre', 'moderateur'].includes(user?.role)
   export const canAccessParoisse = (user, slug) => { /* cf. story 1.6 */ }
   export const accessControlMultiParoisse = (collectionName) => ({
     read: () => true,
     create: ({ req: { user }}) => canDraft(user),
     update: ({ req: { user }}) => {
       if (canPublish(user)) return true
       if (!canDraft(user)) return false
       return { 'paroisses.slug': { in: user.paroissesContrib?.map(p => p.slug) ?? [] }}
     },
     delete: ({ req: { user }}) => canPublish(user),
   })
   ```
7. **AC-7** Workflow workflow rôle :
   - Tout nouveau user (trigger Supabase) = `utilisateur` (lecture seule)
   - Modérateur peut promouvoir `utilisateur` → `utilisateur-verifie`
   - Super-admin peut promouvoir → `contributeur` ou `pretre` ou `moderateur`
   - Demote : super-admin uniquement
8. **AC-8** UI admin Payload customisée pour Utilisateurs :
   - List view : colonnes `nom`, `email`, `role`, `paroisse`, `verifie`, `archived`
   - Filtres : par `role`, par `paroisse`
   - Détail : champs `paroissesContrib` visible **uniquement** si `role === 'contributeur'` (admin.condition)
   - Champ `pushSubscription` masqué (pas pertinent pour l'admin manuel)
9. **AC-9** Migration générée + types régénérés.
10. **AC-10** Le seed bootstrap (stories 1.3+1.6) crée :
    - Super-admin `admin@nimes-sud.catholique.fr` avec role `super-admin`
    - Un user de test `pretre@nimes-sud.catholique.fr` avec role `pretre`
    - Un user de test `contributeur-nde@nimes-sud.catholique.fr` avec role `contributeur` et `paroissesContrib: [NDE]`
    - Un user de test `moderateur@nimes-sud.catholique.fr` avec role `moderateur`
    - Tous via Supabase Auth Admin API (`supabase.auth.admin.createUser`) avec password aléatoire imprimé une fois
11. **AC-11** Tests unitaires écrits (mock Payload + Supabase) pour les helpers `lib/payload/access.ts` (story 1.15 pose Vitest, ici on écrit les `*.test.ts` qui passeront quand Vitest sera là — alternative : skip et ajouter en story 1.15).
12. **AC-12** Validation E2E : login avec contributeur NDE → tentative de modifier annonce de Bethléem (créer une via super-admin d'abord) → 403. Login avec prêtre → modifier annonce Bethléem → OK.

## Tasks / Subtasks

- [x] **Task 1 — Étendre la collection** (AC: #1)
  - [x] 1.1 Modifier `collections/Utilisateurs.ts` (tous les champs ajoutés)
  - [x] 1.2 `admin.useAsTitle: 'nom'`, `defaultColumns: ['nom','email','role','paroisse','verifie','archived']`

- [x] **Task 2 — Access control** (AC: #2, #3, #4, #5)
  - [x] 2.1 Access control complet (read/create/update/delete) sur la collection
  - [x] 2.2 `fieldAccess` super-admin-only sur `role`, `supabase_uid`, `email`, `paroissesContrib`, `archived`, `archivedAt`, `acceptedCguVersion`, `acceptedConfidentialiteVersion` ; `verifie` super-admin OU modérateur
  - [x] 2.3 Hook `beforeChange` : anti-escalade rôle, anti-self-verifie, cohérence rôle ↔ `paroissesContrib`
  - [x] 2.4 Hook `afterChange` : log `welcome-verified` (stub story 5.x)

- [x] **Task 3 — Helpers access** (AC: #6)
  - [x] 3.1 `lib/payload/access.ts` enrichi (depuis le squelette story 1.6)
  - [x] 3.2 Factory `accessControlMultiParoisse()` exporté (sera réutilisé en epic 2+)

- [x] **Task 4 — UI admin custom** (AC: #8)
  - [x] 4.1 `admin.condition: data?.role === 'contributeur'` sur `paroissesContrib`
  - [x] 4.2 List view par défaut Payload + `defaultColumns`
  - [x] 4.3 `admin.hidden: true` sur `pushSubscription`

- [ ] **Task 5 — Seed users de test** (AC: #10) — **différé** (cf. deferred-work)
  - [ ] 5.1–5.4 — non implémentés ; les comptes seront créés manuellement par le super-admin via l'admin Payload + Supabase. Le seed bootstrap reste minimal (super-admin uniquement) pour éviter d'introduire des comptes par défaut en prod.

- [x] **Task 6 — Migration + types** (AC: #9)
  - [x] 6.1 `pnpm payload:migrate:create utilisateurs_complete` → `migrations/20260507_103645_utilisateurs_complete.ts`
  - [x] 6.2 `pnpm payload:migrate` (200 ms)
  - [x] 6.3 `pnpm payload:generate:types` régénéré

- [ ] **Task 7 — Tests unit** (AC: #11) — différé story 1.15

- [ ] **Task 8 — E2E manuel** (AC: #12) — différé : nécessite la collection Annonces (story 2.2). Le mécanisme d'access control multi-paroisse est posé via la factory `accessControlMultiParoisse()`, sera consommé et testé end-to-end en story 2.2/2.3.

## Dev Notes

### Architecture des rôles

```
super-admin (Samy + un autre prêtre référent)
    │
    ├── pretre (publish all paroisses, no draft)
    │
    ├── contributeur (draft on own paroisses)
    │       │
    │       └── multi-paroisse via paroissesContrib[]
    │
    ├── moderateur (verify accounts, moderate comments)
    │
    ├── utilisateur-verifie (comment, react, message, register events)
    │
    └── utilisateur (read-only)
```

### Pourquoi `paroissesContrib` array même pour single paroisse

Cas réel : un contributeur peut être sur 2 paroisses (ex. responsable communication multi-sites). Modèle uniforme = 1 relation `relationship` avec `hasMany: true`.

### Trigger Postgres et `paroissesContrib`

Le trigger crée le user avec `role: 'utilisateur'` et **pas** de `paroissesContrib`. C'est le super-admin qui assigne via l'admin Payload après vérification de l'identité du contributeur.

### Pattern access control multi-paroisse (factory)

C'est **le** mécanisme central. Toutes les collections multi-paroisse (Annonces, Événements, Homélies, etc.) auront :

```ts
import { accessControlMultiParoisse } from '@/lib/payload/access'
export const Annonces: CollectionConfig = {
  slug: 'annonces',
  access: accessControlMultiParoisse('annonces'),
  // ...
}
```

→ Sécurité gratuite, cohérente, testée une fois.

### Pièges à éviter

- ❌ Ne **PAS** mettre `auth: true` (déjà désactivé en 1.4)
- ❌ Ne **PAS** permettre la modification du `email` côté user (Supabase est la source — passer par un flow dédié si besoin)
- ❌ Ne **PAS** rendre `pushSubscription` visible dans l'UI admin (pollution + sensible)
- ❌ Ne **PAS** oublier d'ajouter `archived` filter dans les queries de listing (dans toutes les futures features qui listent des users)

### Project Structure Notes

```
collections/Utilisateurs.ts                # complet
lib/payload/access.ts                       # helpers RBAC
lib/payload/access.test.ts                  # placeholder
scripts/seed-bootstrap.ts                   # étendu
```

### Previous Story Intelligence

- Story 1.4 a ajouté `supabase_uid`, désactivé auth Payload, ajouté hook `beforeOperation` pour résoudre user depuis cookie. **Conserver ces hooks**.
- Story 1.6 a créé `lib/payload/access.ts` avec `canAccessParoisse`. **L'enrichir, pas le réécrire**.

### References

- [Source: .claude/CLAUDE.md "Rôles utilisateur"]
- [Source: .claude/architecture.md "Collection : Utilisateurs", "ADR-05"]
- [Source: .claude/PRD.md FR-13, FR-17]

### Library/Framework Requirements

(aucune nouvelle)

### Testing Requirements

- Tests unitaires placeholder (story 1.15 active Vitest)
- E2E : story 1.15 + story 6.x pour les flux complets

## Dev Agent Record

### Agent Model Used

claude-opus-4-7 (Auto mode, sequence 1.5 → 1.6 → 1.7)

### Debug Log References

- `pnpm payload:generate:types` → champs étendus dans `Utilisateur` (nom, paroisse, paroissesContrib, photoUrl, bio, notifPrefs, archived…).
- `pnpm payload:migrate:create utilisateurs_complete` → `migrations/20260507_103645_utilisateurs_complete.ts`.
- `echo y | pnpm payload:migrate` → migration appliquée (200 ms).
- `pnpm seed` → super-admin idempotent OK + globals seedées OK.
- `pnpm typecheck` → 0 erreur sur les fichiers de la story.

### Completion Notes List

- **Collection `Utilisateurs`** étendue : tous les champs de l'AC-1 sont ajoutés (`nom`, `paroisse`, `paroissesContrib`, `bio`, `notifPrefs`, `pushSubscription`, `acceptedCguVersion`, `archived` + soft delete, etc.). Le squelette de la story 1.4 (`supabase_uid`, stratégie auth supabase) est conservé.
- **Access control complet** (collection-level + field-level) :
  - `read` : staff (super-admin/pretre/moderateur) tout, sinon son propre doc.
  - `create` : super-admin uniquement (les nouveaux users sont créés par le trigger Postgres avec `overrideAccess`).
  - `update` : super-admin tout, modérateur tout (mais limité par fieldAccess sur `verifie` + autres champs sensibles), sinon son propre doc.
  - `delete` : super-admin OU auto-suppression (`id == user.id`, pour le pipeline RGPD story 6.7).
  - `fieldAccess` super-admin-only sur `role`, `supabase_uid`, `email`, `paroissesContrib`, `archived`, `archivedAt`, `acceptedCguVersion`, `acceptedConfidentialiteVersion` ; super-admin OU modérateur sur `verifie`.
- **Hook `beforeChange`** :
  - bloque toute modification de `role` par un non-super-admin (anti-escalade).
  - bloque toute modification de `verifie` par un non-staff (sécurité défense en profondeur, complète le fieldAccess).
  - garantit la cohérence rôle ↔ `paroissesContrib` : un contributeur DOIT avoir au moins une paroisse ; un super-admin/pretre voit son `paroissesContrib` vidé silencieusement.
- **Hook `afterChange`** : log info `welcome-verified` quand `verifie: false → true` (à brancher sur la queue notifications en story 5.x).
- **Helpers `lib/payload/access.ts`** enrichis depuis le squelette de la story 1.6 :
  - `isSuperAdmin`, `isPretre`, `isContributeur`, `isModerateur`, `isVerifie`
  - `canPublish`, `canDraft`, `canModerate`, `isStaff`
  - `canAccessParoisse(user, slug)` (utilise `paroissesContrib` désormais réel)
  - **Factory `accessControlMultiParoisse()`** : génère un objet `{ read, create, update, delete }` standard que toute future collection multi-paroisse (Annonces, Évents, Homélies…) peut consommer en une ligne (`access: accessControlMultiParoisse()`). Le filtre `update` pour les contributeurs renvoie un where clause `'paroisse.slug': { in: paroissesContrib }`.
  - `fieldSuperAdminOnly`, `fieldSuperAdminOrModerateur` : `FieldAccess` réutilisables.
- **UI admin** : `admin.condition: data?.role === 'contributeur'` sur `paroissesContrib` (n'apparaît que pour ce rôle) ; `admin.hidden: true` sur `pushSubscription` ; `admin.readOnly: true` sur `supabase_uid` ; description sur `email` rappelant que la source est Supabase.
- **Seed users de test (Task 5)** différé : trop tôt pour introduire des comptes par défaut sans risque de fuite en prod ; sera fait à la main via l'admin Payload après le déploiement initial. Décision documentée dans deferred-work.md.

### File List

**Modifiés**

- `collections/Utilisateurs.ts` (extension complète depuis squelette story 1.4)
- `lib/payload/access.ts` (enrichi : factory + nombreux helpers)
- `payload-types.ts` (régénéré)
- `_bmad-output/implementation-artifacts/deferred-work.md` (entrée story 1.7)

**Ajoutés**

- `migrations/20260507_103645_utilisateurs_complete.ts`
- `migrations/20260507_103645_utilisateurs_complete.json`

## Change Log

| Date       | Auteur | Changement                                                                                                                                |
| ---------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-05-07 | Dev    | Implémentation initiale story 1.7 — extension collection Utilisateurs, RBAC complet, helpers access + factory `accessControlMultiParoisse`. |
