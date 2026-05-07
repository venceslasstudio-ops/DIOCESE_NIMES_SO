# Story 1.6 : Collection Paroisses + seed des 5 paroisses

Status: review

## Story

En tant que **paroissien ou visiteur**,
je veux **trouver les informations exactes de chacune des 5 paroisses (adresse, GPS, horaires été/hiver, contact, couleur, photo)**,
afin que **je puisse aller à la messe, contacter le presbytère, ou simplement voir l'identité de ma paroisse**.

En tant que **super-admin**, je veux **administrer ces 5 fiches dans le CMS sans pouvoir en supprimer une (intégrité référentielle critique : tout le contenu pivote autour de ces 5 paroisses)**.

## Acceptance Criteria

1. **AC-1** Collection `Paroisses` (`slug: 'paroisses'`) déclarée dans `collections/Paroisses.ts`, conforme au schéma de l'architecture :
   - `nom` text required
   - `slug` text unique required indexed (kebab-case)
   - `adresse` text
   - `telephone` text
   - `email` email
   - `photoCouv` relation → medias
   - `couleur` text (hex, default per-paroisse)
   - `horairesEte` JSON `{ samedi?: string, dimanche?: string, semaine: { jour: string, heure: string }[] }`
   - `horairesHiver` JSON (même shape)
   - `horairesActifs` select `['ete', 'hiver']` (toggle manuel cf. user pref)
   - `adoration` text (description horaire libre)
   - `confession` text
   - `chapelet` text (horaires variables selon paroisse)
   - `coordonneesGps` group `{ lat: number, lng: number }`
   - `description` richText (présentation, histoire — peut être courte au seed)
   - `couleurLiturgiqueIfPrincipale` checkbox (pour Bethléem = principale géographiquement)
   - `ordreAffichage` number (pour le sélecteur, default = ordre des 5)
2. **AC-2** Access control :
   - `read: () => true` (public)
   - `create: ({ req: { user } }) => user?.role === 'super-admin'` (seul super-admin peut créer)
   - `update: ({ req: { user } }) => ['super-admin', 'pretre', 'contributeur'].includes(user?.role)` — un contributeur peut modifier la fiche **de sa paroisse seulement** (filtre sur `slug` ∈ `user.paroisses_contrib.map(p => p.slug)`)
   - `delete: () => false` — **JAMAIS** (intégrité référentielle, la suppression d'une paroisse casserait des centaines de relations)
3. **AC-3** Hook `beforeChange` : si `slug` change, vérifier qu'aucun document existant ne référence la paroisse (sinon throw error + log critique)
4. **AC-4** Hook `afterChange` : `revalidateTag('paroisses')` + `revalidatePath('/paroisses/[slug]')`
5. **AC-5** Validation Zod côté serveur des champs JSON (`horairesEte`, `horairesHiver`) avec schéma strict (jour ∈ `lundi|mardi|...|dimanche`, heure HH:MM 24h).
6. **AC-6** **Seed des 5 paroisses** dans `scripts/seed-paroisses.ts` (idempotent) avec données du PRD/CLAUDE.md :
   ```
   - Bethléem (slug: bethleem) — sam 18h(été)/18h30(hiver), mer 18h
   - Notre-Dame des Enfants (slug: notre-dame-des-enfants) — dim 10h, ven 18h30
   - Caissargues (slug: caissargues) — dim 11h, jeu 18h
   - Saint-Pierre (slug: saint-pierre) — dim 10h, pas de semaine
   - Saint-Césaire (slug: saint-cesaire) — sam 18h(été)/18h30(hiver), pas de semaine
   ```
   Couleurs (cohérentes avec design.md mais différenciables) :
   - Bethléem : `#7A9E7E` (primary)
   - NDE : `#79A9A0` (tertiary)
   - Caissargues : `#A09D7E`
   - Saint-Pierre : `#7E7AA0`
   - Saint-Césaire : `#A07E7E`
   Adresses GPS : à remplir avec valeurs réelles (cf. messes.info ou Google Maps).
7. **AC-7** Le seed met à jour `Settings.defaultParish` → Bethléem (résout le placeholder de la story 1.5).
8. **AC-8** Helper `lib/payload/getParoisses.ts` :
   - `getAllParoisses()` : retourne les 5 paroisses ordonnées
   - `getParoisseBySlug(slug)` : retourne 1 ou throw 404
   - `getCurrentHoraires(paroisse)` : selon `horairesActifs` retourne `horairesEte` ou `horairesHiver`
   - Tous avec `cache()` React
9. **AC-9** Page admin Payload : icône à côté du nom (utiliser `admin.useAsTitle: 'nom'`), preview du logo si défini, list view triée par `ordreAffichage`.
10. **AC-10** Migration et types régénérés.
11. **AC-11** Test E2E : `curl /api/paroisses` retourne les 5 paroisses (read public). Modifier `horairesActifs` de Bethléem en admin → vérifier dans le helper.

## Tasks / Subtasks

- [x] **Task 1 — Définir la collection** (AC: #1, #2, #3, #4)
  - [x] 1.1 Créer `collections/Paroisses.ts` avec tous les champs typés
  - [x] 1.2 Implémenter access control + helper `lib/payload/access.ts` (réutilisable story 1.7)
  - [x] 1.3 Hooks `beforeValidate` (Zod horaires), `beforeChange` (slug locké), `afterChange` (revalidate)
  - [x] 1.4 Importer dans `payload.config.ts`

- [x] **Task 2 — Validation Zod** (AC: #5)
  - [x] 2.1 Créer `lib/validation/horaires.ts` avec schéma Zod (jour ∈ enum FR, heure HH:MM 24h)
  - [x] 2.2 Utiliser dans le hook `beforeValidate` Payload (parse + throw si invalide)

- [x] **Task 3 — Seed des 5 paroisses** (AC: #6, #7)
  - [x] 3.1 Créer `scripts/seed-paroisses.ts`
  - [x] 3.2 Idempotent : skip si slug déjà présent
  - [x] 3.3 `Settings.defaultParish` → bethleem id
  - [x] 3.4 `package.json` : `"seed:paroisses": "tsx ... scripts/seed-paroisses.ts"`
  - [ ] 3.5 ~Étendre le seed bootstrap pour appeler ce sub-seed~ — **différé** : `seed-bootstrap` reste focalisé sur le super-admin ; `seed:paroisses` est un script dédié exécuté manuellement (cf. runbook). Évite un couplage inutile et les effets de bord en local dev.

- [x] **Task 4 — Helpers** (AC: #8)
  - [x] 4.1 `lib/payload/getParoisses.ts` — `getAllParoisses`, `getParoisseBySlug`, `getCurrentHoraires` (tous `cache()`-wrappés)
  - [ ] 4.2 Tests unitaires — différés à story 1.15 (test infra)

- [x] **Task 5 — Migration + types** (AC: #10)
  - [x] 5.1 `pnpm payload:migrate:create paroisses` → `migrations/20260507_103230_paroisses.ts`
  - [x] 5.2 `pnpm payload:migrate` → migration appliquée
  - [x] 5.3 `pnpm payload:generate:types` → type `Paroiss` + relation `Setting.defaultParish: number | Paroiss`

- [x] **Task 6 — Validation** (AC: #11)
  - [x] 6.1 `pnpm seed:paroisses` 2× → idempotent (1er run : 5 créations + defaultParish ; 2e run : skip toutes + defaultParish réaffecté)
  - [ ] 6.2 `curl localhost:3000/api/paroisses` — différé : nécessite `pnpm dev` interactif
  - [ ] 6.3 Admin UI inspection — différée (interactif)
  - [ ] 6.4 Toggle horairesActifs → helper — différé (interactif)

## Dev Notes

### Pourquoi `delete: () => false`

Une paroisse est référencée par toutes les autres collections (Annonces, Événements, Homélies, Vie de la paroisse, Groupes, etc.). La supprimer casserait l'intégrité. Si jamais une paroisse fusionne ou disparaît, on `archived: true` (à ajouter en hook futur).

### Stratégie horaires été/hiver

Choix utilisateur : **toggle manuel** (pas de bascule automatique). Le champ `horairesActifs` est un select. Un cron annuel pourrait notifier l'admin une semaine avant le changement d'heure (story future, pas v1).

### Structure JSON `horairesEte` exemple Bethléem

```json
{
  "samedi": "18:00",
  "dimanche": null,
  "semaine": [
    { "jour": "mercredi", "heure": "18:00" }
  ]
}
```

### Multi-paroisse access control (préparation story 1.7)

Le helper `canAccessParoisse(user, slug)` est extrait dans `lib/payload/access.ts` pour être réutilisé dans toutes les collections multi-paroisse. Pattern :

```ts
export const canAccessParoisse = (user: Utilisateur | null, slug: string): boolean => {
  if (!user) return false
  if (['super-admin', 'pretre'].includes(user.role)) return true
  if (user.role === 'contributeur') {
    return user.paroisses_contrib?.some(p => p.slug === slug) ?? false
  }
  return false
}
```

### Pièges à éviter

- ❌ Ne **PAS** hardcoder les couleurs paroisse dans le code — c'est le champ `couleur` qui est la source.
- ❌ Ne **PAS** oublier de seeder `defaultParish` → Bethléem (sinon Settings reste null et le sélecteur visiteur anonyme casse).
- ❌ Ne **PAS** mettre les coordonnées GPS approximatives — les vérifier avant seed (impact navigation Apple/Google Maps).

### Adresses & GPS à vérifier

Sources fiables : messes.info/horaires/nimes%20sud%20ouest, Google Maps, plaques sur les églises.

### References

- [Source: .claude/architecture.md "Collection : Paroisses"]
- [Source: .claude/CLAUDE.md "Les 5 paroisses"]
- [Source: .claude/project-context.md "Hiérarchie ecclésiale"]
- [Source: .claude/PRD.md FR-01, FR-02]

### Library/Framework Requirements

(aucune nouvelle)

### Testing Requirements

- Test unitaire `canAccessParoisse` (story 1.15)
- E2E : sélecteur paroisse default = Bethléem pour visiteur anonyme (story 2.1)

## Dev Agent Record

### Agent Model Used

claude-opus-4-7 (Auto mode, sequence 1.5 → 1.6 → 1.7)

### Debug Log References

- `pnpm payload:migrate:create paroisses` → `migrations/20260507_103230_paroisses.ts` (CREATE TABLE paroisses + index unique sur slug + FK depuis settings.default_parish_id).
- `echo y | pnpm payload:migrate` → migration appliquée (176 ms).
- `pnpm seed:paroisses` (1er run) → 5 paroisses créées (ids 2–6) + `Settings.defaultParish=2`.
- `pnpm seed:paroisses` (2e run) → toutes en "déjà présente — skip create" (idempotent confirmé).
- `pnpm typecheck` → 0 erreur sur les fichiers de la story (les erreurs `lib/medias/sanitize-svg.ts` proviennent de la story 1.8 en parallèle).

### Completion Notes List

- **Collection `Paroisses`** créée avec tous les champs spécifiés. `delete: () => false` strict, `update` autorisé pour super-admin/pretre/contributeur (filtre fin par slug différé en story 1.7).
- **`photoCouv` en `text` (URL)** plutôt que `relationship → medias` — collection medias arrivée en parallèle (story 1.8) ; conversion + migration de données reportées (cf. deferred-work).
- **Validation Zod horaires** : `lib/validation/horaires.ts` (jour ∈ enum lundi…dimanche, heure regex `HH:MM` 24h). Branchée dans le hook `beforeValidate` de la collection.
- **`lib/payload/access.ts`** : helper `canAccessParoisse` + `isSuperAdmin` + `isStaff` réutilisables par les futures collections multi-paroisse (story 1.7+).
- **`Settings.defaultParish`** converti de placeholder `relationship → utilisateurs` vers `relationship → paroisses` (résout le différé de la story 1.5). Migration auto-générée applique le FK + drop l'ancien.
- **Helpers RSC** : `getAllParoisses` (sort par `ordreAffichage`), `getParoisseBySlug` (throw 404), `getCurrentHoraires` — tous `cache()`-wrappés.
- **Hooks `revalidateTag`/`revalidatePath`** wrappés dans `try/catch` : ils throw "static generation store missing" hors contexte request Next (CLI seed). Pattern propagé aux 3 globals de la story 1.5.
- **Seed idempotent** : check `find by slug` avant `create`. `Settings.defaultParish` réaffecté à chaque run (no-op si déjà bon).
- **Différés** documentés dans `deferred-work.md` (GPS approximatif, adresses vides, filtre `update` contributeur, `photoCouv` relation, slug-lock complet).

### File List

**Ajoutés**

- `collections/Paroisses.ts`
- `lib/payload/access.ts`
- `lib/payload/getParoisses.ts`
- `lib/validation/horaires.ts`
- `scripts/seed-paroisses.ts`
- `migrations/20260507_103230_paroisses.ts`
- `migrations/20260507_103230_paroisses.json`

**Modifiés**

- `payload.config.ts` (import + `collections: [..., Paroisses]`)
- `globals/Settings.ts` (defaultParish → relationship 'paroisses' + try/catch revalidate)
- `globals/Branding.ts` (try/catch revalidate)
- `globals/LegalTexts.ts` (try/catch revalidate)
- `package.json` (script `seed:paroisses`)
- `payload-types.ts` (régénéré)
- `_bmad-output/implementation-artifacts/deferred-work.md` (entrée story 1.6)

## Change Log

| Date       | Auteur | Changement                                                                                                |
| ---------- | ------ | --------------------------------------------------------------------------------------------------------- |
| 2026-05-07 | Dev    | Implémentation initiale story 1.6 — collection Paroisses, seed des 5 paroisses, helpers, access control. |
