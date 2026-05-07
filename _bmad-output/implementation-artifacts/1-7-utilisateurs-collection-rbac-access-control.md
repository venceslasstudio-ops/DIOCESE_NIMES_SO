# Story 1.7 : Collection Utilisateurs complète + RBAC + access control multi-paroisse

Status: ready-for-dev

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

- [ ] **Task 1 — Étendre la collection** (AC: #1)
  - [ ] 1.1 Modifier `collections/Utilisateurs.ts` (ajouter tous les champs)
  - [ ] 1.2 `admin.useAsTitle: 'nom'`, `admin.defaultColumns: ['nom', 'email', 'role', 'paroisse', 'verifie']`

- [ ] **Task 2 — Access control** (AC: #2, #3, #4, #5)
  - [ ] 2.1 Implémenter access control complet sur la collection
  - [ ] 2.2 `fieldAccess` pour empêcher modification self du `role`, `paroissesContrib`, `verifie`, `supabase_uid`
  - [ ] 2.3 Hooks `beforeChange` (validation rôle/paroisses_contrib coherence)
  - [ ] 2.4 Hook `afterChange` notification welcome

- [ ] **Task 3 — Helpers access** (AC: #6)
  - [ ] 3.1 Créer/compléter `lib/payload/access.ts`
  - [ ] 3.2 Exporter le factory `accessControlMultiParoisse(collectionName)` qui sera réutilisé dans les stories 2-4

- [ ] **Task 4 — UI admin custom** (AC: #8)
  - [ ] 4.1 `admin.condition` sur `paroissesContrib` (afficher si role = contributeur)
  - [ ] 4.2 Custom list view (par défaut Payload)
  - [ ] 4.3 Cacher `pushSubscription`

- [ ] **Task 5 — Seed users de test** (AC: #10)
  - [ ] 5.1 Étendre `scripts/seed-bootstrap.ts` avec les 4 users de test
  - [ ] 5.2 Utiliser Supabase Auth Admin API (nécessite SERVICE_ROLE_KEY) — créer user → trigger crée Payload row → mettre à jour role/paroissesContrib via Payload API
  - [ ] 5.3 Print les passwords générés une seule fois en console (avec instructions de copier dans password manager)
  - [ ] 5.4 Idempotence (skip si déjà existants)

- [ ] **Task 6 — Migration + types** (AC: #9)
  - [ ] 6.1 `pnpm payload:migrate:create utilisateurs-complete`
  - [ ] 6.2 `pnpm payload:migrate`
  - [ ] 6.3 `pnpm payload:generate:types`

- [ ] **Task 7 — Tests unit** (AC: #11)
  - [ ] 7.1 Placeholder `lib/payload/access.test.ts` (à activer en story 1.15) avec cas : super-admin → all, contributeur NDE → ses paroisses, utilisateur → 0

- [ ] **Task 8 — E2E manuel** (AC: #12)
  - [ ] 8.1 Login admin → créer Annonce sur Bethléem (collection sera disponible story 2.2 — pour cette story 1.7 on créera un placeholder Annonces minimum si nécessaire, ou on testera manuellement via l'API REST `/api/utilisateurs` avec un mock)
  - [ ] 8.2 Login contributeur NDE → tentative `PATCH /api/utilisateurs/[other-id]` → 403
  - [ ] 8.3 Login utilisateur basique → tentative changer son `role` → 403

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
### Debug Log References
### Completion Notes List
### File List
