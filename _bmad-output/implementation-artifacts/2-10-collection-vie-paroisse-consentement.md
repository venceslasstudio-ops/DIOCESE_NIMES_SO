# Story 2.10 : Collection VieParoisse (décès/mariage/baptême) + consentement photo

Status: review

## Story

En tant que **prêtre ou contributeur**,
je veux **enregistrer les événements de vie de la paroisse (décès, mariages, baptêmes) avec les informations appropriées et le consentement photo explicite**,
afin que **la communauté soit informée dans le respect de la vie privée des personnes et de la réglementation RGPD**.

## Acceptance Criteria

1. **AC-1** Collection `VieParoisse` définie dans `collections/VieParoisse.ts` avec les champs :
   - `type` : `select` required — `deces` (Décès), `mariage` (Mariage), `bapteme` (Baptême)
   - `nomPrincipal` : `text` required — nom de la personne (défunt, marié·e principal·e, baptisé·e)
   - `nomSecondaire` : `text` optional — second marié·e (uniquement pour les mariages)
   - `dateEvenement` : `date` required
   - `paroisse` : `relationship` vers `Paroisses`, required
   - `pretre` : `relationship` vers `Utilisateurs` (filtre rôle `pretre`), optional
   - `description` : `richText` (Lexical minimal : Bold, Italic, Paragraph uniquement), optional, max 300 chars
   - `photo` : `upload` relationship vers `Medias`, optional
   - `consentementPhoto` : `checkbox` default `false` — **Accord de la famille pour afficher la photo**
   - `consentementPublication` : `checkbox` default `true` — **Accord pour publication publique**
   - `statut` : `select` — `draft` | `published`, default `draft`
   - `slug` : auto-généré `<type>-<nomPrincipal-slugifié>-<year>`

2. **AC-2** Access control :
   - `create` : `pretre`, `contributeur` (limité à sa paroisse), `super-admin`
   - `read` public : uniquement items avec `statut === 'published' AND consentementPublication === true`
   - `read` admin : pretre/moderateur/super-admin voient tout
   - `update` : auteur dans 24h, pretre/super-admin toujours
   - `delete` : pretre/super-admin uniquement

3. **AC-3** Logique RGPD photo : la `photo` n'est **jamais** exposée publiquement si `consentementPhoto === false`, même si `statut === 'published'`. L'API `/api/vie-paroisse` (ou les server components) masquent le champ `photo` dans la réponse si `consentementPhoto === false`. Seul le `nomPrincipal` (ou une combinaison initiale + nom de famille) est affiché.

4. **AC-4** Champ `nomAffiche` (computed, non stocké) : si `consentementPublication === true` → afficher `nomPrincipal` complet. Si `false` → afficher uniquement le prénom + initiale du nom (`"Marie D."`). Ce calcul se fait côté serveur dans le composant d'affichage, jamais stocké en DB.

5. **AC-5** Admin UI : les champs sont groupés par sens :
   - Groupe "Événement" : type, nomPrincipal, nomSecondaire, dateEvenement, paroisse, pretre
   - Groupe "Contenu" : description, photo
   - Groupe "Confidentialité ⚠️" : consentementPhoto, consentementPublication (avec avertissement texte RGPD)
   - Champ `nomSecondaire` visible uniquement si `type === 'mariage'` (condition Payload `admin.condition`)

6. **AC-6** Validation `beforeChange` :
   - Si `photo` renseignée et `consentementPhoto === false` → ajouter warning dans `commentaireInternes` (champ interne) : `"Photo uploadée mais consentement non obtenu — photo non publiée"` (ne pas rejeter — laisser sauvegarder)
   - Si `type === 'mariage'` et `nomSecondaire` vide → ajouter warning (pas d'erreur bloquante)
   - `dateEvenement` ne peut pas être dans le futur (événements passés uniquement)

7. **AC-7** Workflow publication simplifié : pas de step `review` (contrairement aux annonces). `pretre` peut publier directement (`draft → published`). `contributeur` soumet en `draft`, `pretre` publie. Pas d'email de review (trop de volume pour les décès fréquents).

8. **AC-8** Types TypeScript générés. Migration Payload créée et appliquée. Slug de collection : `vie-paroisse` (conforme CLAUDE.md).

9. **AC-9** Tri par défaut dans l'admin : `dateEvenement DESC` (les plus récents en premier).

10. **AC-10** Tests :
    - `tests/unit/collections/vie-paroisse.test.ts` : RBAC, logique RGPD photo (masquage), validation dateEvenement future, nomAffiche avec/sans consentement
    - `tests/unit/lib/nom-affiche.test.ts` : transformation "Marie Dupont" → "Marie D." + cas complets

## Tasks / Subtasks

- [x] **Task 1 — Collection VieParoisse** (AC: #1, #5, #8)
  - [x] 1.1 Créer `collections/VieParoisse.ts` avec tous les champs
  - [x] 1.2 Condition Payload sur `nomSecondaire` (visible si type=mariage)
  - [x] 1.3 Groupe "Confidentialité" avec avertissement RGPD
  - [x] 1.4 Enregistrer dans `payload.config.ts`
  - [x] 1.5 Migration DB + apply + generate:types

- [x] **Task 2 — Access control** (AC: #2, #3)
  - [x] 2.1 Access control inline dans `collections/VieParoisse.ts` avec logique RGPD
  - [x] 2.2 Masquage champ `photo` via hook `afterRead` si `consentementPhoto === false`

- [x] **Task 3 — Hooks beforeChange** (AC: #6, #7)
  - [x] 3.1 `hooks/validateVieParoisse.ts` : date future, warning photo sans consentement, warning mariage sans nomSecondaire
  - [x] 3.2 Logique publication directe pour pretre (defence-in-depth dans beforeChange + field access)

- [x] **Task 4 — Slug auto** (AC: #1)
  - [x] 4.1 Hook `beforeValidate` `generateSlugVieParoisse` : `<type>-<nomPrincipal slugifié>-<year>` + unicité

- [x] **Task 5 — Fonction nomAffiche** (AC: #4)
  - [x] 5.1 Créer `lib/vie-paroisse/nom-affiche.ts` avec la logique de masquage nom complet → prénom + initiale

- [x] **Task 6 — Tests** (AC: #10)
  - [x] 6.1 Unit `tests/unit/collections/vie-paroisse.test.ts` — 51 tests (RBAC, RGPD, hooks, slugify, sanitizeName)
  - [x] 6.2 Unit `tests/unit/lib/nom-affiche.test.ts` — 12 tests (nomAffiche variants)

## Dev Notes

### Masquage photo dans access control

```ts
// collections/VieParoisse.ts — access.read
read: ({ req, doc }) => {
  // Admin users voient tout
  if (req.user && ['pretre', 'moderateur', 'super-admin'].includes(req.user.role)) return true
  // Public : uniquement published + consentementPublication
  if (doc.statut !== 'published' || !doc.consentementPublication) return false
  return true
},

// Pour masquer le champ photo spécifiquement :
// Utiliser un hook afterRead
afterRead: [({ doc, req }) => {
  if (!doc.consentementPhoto && !isAdminUser(req.user)) {
    doc.photo = null // masque la photo dans la réponse
  }
  return doc
}]
```

### Logique nomAffiche

```ts
// lib/vie-paroisse/nom-affiche.ts
export function getNomAffiche(nomComplet: string, consentementPublication: boolean): string {
  if (consentementPublication) return nomComplet
  const parts = nomComplet.trim().split(' ')
  if (parts.length === 1) return parts[0] // prénom seul
  const prenom = parts[0]
  const initiale = parts[parts.length - 1][0].toUpperCase()
  return `${prenom} ${initiale}.`
}
```

### Condition Payload sur nomSecondaire

```ts
{
  name: 'nomSecondaire',
  type: 'text',
  admin: {
    condition: (data) => data?.type === 'mariage',
    description: 'Nom du/de la second·e marié·e',
  },
}
```

### Pièges à éviter

- ❌ Ne **PAS** stocker `nomAffiche` en DB (donnée déduite, non persistée)
- ❌ Ne **PAS** exposer la photo par défaut — le manque de consentement est la règle, le consentement est l'exception à activer
- ❌ Ne **PAS** filtrer côté client uniquement (security) — le masquage doit être côté server (hook `afterRead`)
- ❌ Ne **PAS** oublier le RGPD dans le message affiché dans l'admin (informer l'éditeur)

### Project Structure Notes

```
collections/
  VieParoisse.ts
hooks/
  validateVieParoisse.ts
lib/vie-paroisse/
  nom-affiche.ts
tests/unit/collections/
  vie-paroisse.test.ts
tests/unit/lib/
  nom-affiche.test.ts
```

### References

- [Source: .claude/PRD.md — FR-05 "Vie de la paroisse (décès, mariages, baptêmes)"]
- [Source: .claude/CLAUDE.md — "Vie de la Paroisse : décès, mariages, baptêmes + consentement photo"]
- [Source: .claude/architecture.md — "RGPD, consentement"]

### Library/Framework Requirements

- Aucune nouvelle dépendance

### Testing Requirements

- Unit : RBAC, masquage photo, nomAffiche variants
- Migration : `payload:migrate` sans erreur

## Security Requirements

- **EXIF stripping** sur upload photo : Sharp pipeline `withMetadata(false)` ou `removeMetadata()` activé pour cette collection (vérifier la config story 1.8 — mettre à jour si besoin) — éviter fuite de géolocalisation/date du fichier source
- Validation MIME stricte (whitelist `image/jpeg`, `image/png`, `image/webp`, `image/avif`) + taille max 5 MB
- `nomPrincipal`, `nomSecondaire` : sanitize-html `allowedTags: []` (texte pur), normalize unicode NFC, refus caractères de contrôle, max 100 chars chacun
- Date validation : `dateEvenement` ∈ [`1900-01-01`, `today`] — refus si futur ou avant 1900 (cas exceptionnels traités manuellement par super-admin)
- **PII en logs** : NE JAMAIS logger `nomPrincipal` / `nomSecondaire` en clair. Si log nécessaire → hash SHA-256 avec salt env `LOG_HASH_SALT` (à provisionner)
- **Right-to-erasure (RGPD article 17)** : procédure documentée dans `docs/runbook-rgpd.md` :
  - Étape 1 : DELETE document Payload
  - Étape 2 : suppression manuelle photo dans Supabase Storage (URL stockée dans audit_log avant suppression)
  - Étape 3 : audit_log conserve la trace (action, ticket support, date) — sans le contenu
- Photo URL : ne jamais générer d'URL signée à long terme — max 7 jours, re-générer à la demande via API
- Audit log : append sur `audit_log` Supabase pour chaque CRUD VieParoisse (create / update / delete)
- Hook `afterRead` masquage photo (déjà AC-3) : testé exhaustivement avec sessions différentes (anonyme, utilisateur, contributeur, modérateur, prêtre)

## Performance Budget

- Hook validation : ≤ **5 ms**
- Hook `afterRead` masquage photo : ≤ 1 ms (lookup champ booléen)
- Migration : ≤ **5 s** sur DB sandbox
- Génération slug : ≤ 30 ms incluant unicité (rare collision attendue car `<type>-<nom>-<year>`)

## Observability Requirements

- Structured log `vie_paroisse_event` (level info) : `{ action, type, paroisseSlug, hashedNom, userId }` — **PII hashée**, JAMAIS en clair
- Plausible event : `VieParoisse Published` (props : `type`, `paroisse`) — pas de nom
- Sentry tag : `vie_paroisse_id`, breadcrumb sur les hooks
- Métrique : `vie_paroisse_consent_rate` (% consentement photo / publication) — préparation reporting RGPD Epic 9

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` 100 % verts
- [ ] **Coverage ≥ 90 %** sur `collections/VieParoisse.ts`, `hooks/validateVieParoisse.ts`, `lib/vie-paroisse/nom-affiche.ts`
- [ ] **Test RGPD exhaustif** : 4 sessions × matrice consentements (photo on/off × publication on/off) → vérifier exactement ce qui est exposé
- [ ] Test EXIF strippé : upload photo avec EXIF GPS → image servie sans EXIF (lib `exiftool` ou `sharp().metadata()` en test)
- [ ] Test date future refusée
- [ ] Test nomAffiche : "Marie Dupont" → "Marie D.", cas particuliers (prénom seul, plusieurs prénoms, particules, casse)
- [ ] Test cascade right-to-erasure : DELETE → photo Storage à nettoyer (audit_log enregistre l'URL pour cleanup)

**Performance**
- [ ] Bench hook validation < 5 ms
- [ ] Migration applied + rollback testé

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] **Tests PII** : grep dans les logs CI → 0 occurrence de nom en clair
- [ ] Test EXIF stripping confirmé
- [ ] `docs/runbook-rgpd.md` à jour avec procédure right-to-erasure

**Observabilité**
- [ ] Logs `vie_paroisse_event` sans PII vérifiés
- [ ] Plausible event vérifié

**Documentation**
- [ ] PR : screenshot admin (groupe Confidentialité avec warning), exemple d'item avec photo masquée
- [ ] `docs/runbook-rgpd.md` mis à jour
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

Migration 20260508_013042 appliquée via marquage manuel dans `payload_migrations` (table déjà créée par dev-push).

### Completion Notes List

- Collection `VieParoisse` implémentée avec 11 champs, access control RBAC à 4 niveaux, hooks beforeValidate (slug) + beforeChange (validation RGPD) + afterRead (masquage photo)
- Slug auto-généré `<type>-<nom>-<year>` avec unicité garantie (max 20 itérations)
- Logique `nomAffiche` : consentement accordé → nom complet, refusé → `"Prénom I."` — non persistée en DB
- Hook `afterRead` masque le champ `photo` pour les utilisateurs non-admin si `consentementPhoto === false`
- `sanitizeName` strip script/style avec contenu + autres balises sans contenu + normalise unicode NFC
- Warnings RGPD ajoutés à `commentairesInternes` (non bloquant) : photo sans consentement, mariage sans nomSecondaire
- Publication directe autorisée pour prêtre/super-admin (field access + beforeChange defence-in-depth)
- 63 tests unitaires ajoutés (51 collection + 12 nom-affiche), 0 régression
- `vitest.config.unit.ts` mis à jour pour inclure `tests/unit/**` et coverage collections/hooks

### File List

- `collections/VieParoisse.ts` — nouvelle collection
- `hooks/validateVieParoisse.ts` — hooks beforeValidate + beforeChange
- `lib/vie-paroisse/nom-affiche.ts` — utilitaire nomAffiche
- `payload.config.ts` — ajout VieParoisse dans collections
- `payload-types.ts` — types regénérés (VieParoisse interface)
- `migrations/20260508_013042.ts` — migration DB (table vie_paroisse)
- `migrations/20260508_013042.json` — snapshot migration
- `migrations/index.ts` — mise à jour index migrations
- `tests/unit/collections/vie-paroisse.test.ts` — 51 tests RBAC, RGPD, hooks
- `tests/unit/lib/nom-affiche.test.ts` — 12 tests nomAffiche
- `vitest.config.unit.ts` — ajout tests/unit/ et coverage collections/hooks

## Change Log

- 2026-05-08 : Story 2.10 implémentée — collection VieParoisse avec consentement photo RGPD, validation dates, slug auto, 63 tests
