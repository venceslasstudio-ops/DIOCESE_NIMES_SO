# Story 1.5 : Globals Payload (Settings, Branding, LegalTexts)

Status: ready-for-dev

## Story

En tant que **super-admin**,
je veux **configurer dans le CMS la paroisse par défaut affichée aux visiteurs anonymes, la palette/logo (override design.md si besoin), les coordonnées d'urgence (numéro veille obsèques 06 08 93 81 07), le n° DPO, et les textes légaux (mentions, CGU, politique de confidentialité)**,
afin que **ces réglages globaux puissent évoluer sans déploiement et que toutes les pages publiques en consomment une seule source de vérité**.

## Acceptance Criteria

1. **AC-1** Trois Globals Payload sont définis dans `globals/` :
   - `Settings.ts` (`slug: 'settings'`)
   - `Branding.ts` (`slug: 'branding'`)
   - `LegalTexts.ts` (`slug: 'legal-texts'`)
2. **AC-2** Global **`Settings`** champs :
   - `defaultParish` : relation → `paroisses` (ce qui sera affiché aux visiteurs anonymes ; defaut: Bethléem en seed) — required
   - `urgencyPhone` : text (ex. `06 08 93 81 07`)
   - `urgencyLabel` : text (ex. `Veille obsèques`)
   - `dpoContact` : text (ex. `dpo@diocese-nimes.fr`)
   - `dioceseDonationsUrl` : text URL (`https://donnons-gard-catholique.fr`)
   - `wpDioceseUrl` : text URL (`https://nimes-catholique.fr`)
   - `messesInfoUrl` : text URL
   - `aelfFallbackUrl` : text URL (`https://www.aelf.org/office-messe`)
   - `enableMaintenance` : checkbox (basculer le site en mode maintenance)
   - `maintenanceMessage` : richText
3. **AC-3** Global **`Branding`** champs :
   - `logoMain` : relation → medias (logo principal carré, transparent)
   - `logoFooter` : relation → medias (variante adaptée footer, peut être identique)
   - `appIconSvg` : relation → medias (SVG source pour génération icônes PWA en story 1.12)
   - `ogDefaultImage` : relation → medias (1200×630 pour Open Graph par défaut)
   - `colorPrimaryOverride` : text (hex optionnel ; si vide, utilise design.md `#7A9E7E`)
   - `colorAccentOverride` : text (hex optionnel)
   - `appName` : text (default `Paroisse Nîmes Sud-Ouest`)
   - `appShortName` : text (default `Nîmes Sud-Ouest Catho`)
   - `metaDescription` : text (default 160 chars)
4. **AC-4** Global **`LegalTexts`** champs :
   - `mentionsLegales` : richText (Lexical, full features)
   - `cgu` : richText
   - `confidentialite` : richText
   - `mentionsLegalesVersion` : text (ex. `2026-05-07`) — utilisé pour invalider l'acceptation des CGU si la version change
   - `cguVersion` : text
   - `confidentialiteVersion` : text
   - Hook `beforeChange` : si une version change, set un flag global `requireReacceptance: true` (consommé par story 9.7)
5. **AC-5** Helper `lib/payload/getSettings.ts` : `async function getSettings(): Promise<Settings>` qui charge le global avec `cache()` React. Idem pour `getBranding()`, `getLegalTexts()`.
6. **AC-6** Le root layout (`app/layout.tsx`) charge `Branding` et applique `appName` au `<title>` par défaut + `colorPrimaryOverride` à la CSS variable `--color-primary` via un `<style>` inline si présent.
7. **AC-7** Access control des Globals :
   - `read: () => true` (les valeurs sont publiques sauf `dpoContact` qui peut rester en read-restricted ; mais c'est un email donc semi-public OK)
   - `update: ({ req: { user } }) => user?.role === 'super-admin'`
8. **AC-8** Hook `afterChange` sur `Settings` qui invalide le cache de page (`revalidatePath('/')`, `revalidateTag('settings')`).
9. **AC-9** Migration générée (`pnpm payload:migrate:create globals`) et appliquée.
10. **AC-10** Seed de bootstrap pour les 3 globals avec valeurs par défaut documentées.
11. **AC-11** Validation : ouvrir `/admin`, voir 3 entrées Globals dans la sidebar, éditer la valeur `urgencyPhone` à `06 08 93 81 07`, sauvegarder, vérifier que le helper `getSettings()` retourne la nouvelle valeur.

## Tasks / Subtasks

- [ ] **Task 1 — Définir Globals** (AC: #1, #2, #3, #4, #7)
  - [ ] 1.1 Créer `globals/Settings.ts` avec tous les champs et access control
  - [ ] 1.2 Créer `globals/Branding.ts`
  - [ ] 1.3 Créer `globals/LegalTexts.ts` + hook `beforeChange` pour versioning
  - [ ] 1.4 Importer les 3 globals dans `payload.config.ts` (`globals: [Settings, Branding, LegalTexts]`)

- [ ] **Task 2 — Helpers** (AC: #5)
  - [ ] 2.1 Créer `lib/payload/getSettings.ts`, `getBranding.ts`, `getLegalTexts.ts`
  - [ ] 2.2 Pattern : `cache()` React + `getPayloadHMR().findGlobal({slug, depth: 2})`
  - [ ] 2.3 Exporter aussi un type strict (utiliser les types générés Payload)

- [ ] **Task 3 — Application au layout** (AC: #6)
  - [ ] 3.1 Modifier `app/layout.tsx` pour charger `Branding` (Server Component)
  - [ ] 3.2 Définir `metadata.title.template`, `metadata.description`, `metadata.openGraph.images`
  - [ ] 3.3 Si `colorPrimaryOverride` présent, injecter `<style>` inline avec override CSS variable

- [ ] **Task 4 — Cache invalidation** (AC: #8)
  - [ ] 4.1 Hook `afterChange` Settings → `revalidatePath('/')` + `revalidateTag('settings')`
  - [ ] 4.2 Hook `afterChange` Branding → `revalidatePath('/', 'layout')` (recharge le layout)
  - [ ] 4.3 Hook `afterChange` LegalTexts → `revalidatePath('/legal/[...]')`

- [ ] **Task 5 — Migrations & seed** (AC: #9, #10)
  - [ ] 5.1 `pnpm payload:migrate:create globals`
  - [ ] 5.2 `pnpm payload:migrate`
  - [ ] 5.3 Étendre `scripts/seed-bootstrap.ts` avec valeurs par défaut (sera complété quand les paroisses seedées seront en story 1.6 — utiliser `defaultParish: null` ici, mis à jour à `bethleem` en story 1.6)
  - [ ] 5.4 Pour `LegalTexts` : insérer un placeholder "À rédiger" (sera rempli en story 9.7)

- [ ] **Task 6 — Validation manuelle** (AC: #11)
  - [ ] 6.1 `pnpm dev` → `/admin` → voir Globals sidebar
  - [ ] 6.2 Éditer `urgencyPhone`, sauvegarder
  - [ ] 6.3 Créer une page test temporaire qui appelle `getSettings()` et affiche la valeur — confirmer qu'elle reflète la modif
  - [ ] 6.4 Supprimer la page test

## Dev Notes

### Pourquoi des Globals (et pas des collections)

Payload distingue **Collections** (multiples documents : Annonces, Évents) et **Globals** (singletons : Settings d'app). Les Globals ont une seule rangée en DB et sont parfaits pour la config.

### Stratégie de versioning des CGU

Le pattern : chaque texte a une `*Version` (string). Quand l'admin la change (date ISO), un hook met un flag pour forcer l'utilisateur à ré-accepter. Implémenté en story 9.7 (front), ici on pose juste le mécanisme côté CMS.

### Pièges à éviter

- ❌ Ne **PAS** mettre `colorPrimaryOverride` en valeur par défaut hardcodée — laisser vide pour que design.md soit la source.
- ❌ Ne **PAS** charger les Globals dans des Client Components — toujours Server Components + props.
- ❌ Ne **PAS** appeler `findGlobal` sans `cache()` (sinon DB hit à chaque RSC).

### Project Structure Notes

```
globals/
  Settings.ts
  Branding.ts
  LegalTexts.ts
lib/payload/
  getSettings.ts
  getBranding.ts
  getLegalTexts.ts
```

### References

- [Source: .claude/architecture.md "Schéma de données"]
- [Source: .claude/CLAUDE.md "Payload CMS"]
- Payload Globals : https://payloadcms.com/docs/configuration/globals

### Library/Framework Requirements

(aucune nouvelle dépendance — utilise Payload de la story 1.3)

### Testing Requirements

- Test unitaire : `getSettings()` returns expected shape (story 1.15).
- Manuel : voir Task 6.

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
