# Story 7.9 : Profils publics prêtres / EAP (`/equipe/[slug]`) + bio éditable

Status: ready-for-dev

## Story

En tant que **paroissien ou visiteur cherchant à identifier le prêtre, le diacre, ou un responsable EAP de l'ensemble Nîmes Sud-Ouest**,
je veux **arriver sur `/equipe/[slug]` et voir un profil public de qualité — photo, fonction, paroisse, biographie, charismes/champs custom, contact contextuel (pas d'email perso direct), et liens vers ses dernières homélies/annonces si applicable**,
afin de **mettre un visage sur la personne, comprendre son rôle, et savoir comment l'aborder**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.7 (Utilisateurs RBAC, rôles `pretre`/`contributeur`/`super-admin`/`moderateur`/`utilisateur-verifie`/`utilisateur`).
  - Story 6.1 (page profil édition self — réutilise `<UserAvatar>`, `<BioEditor>`, `<CustomFieldsEditor>`).
  - Story 6.2 (galerie avatars saints).
  - Story 6.6 (privacy prefs — visibilité publique du profil).
  - Story 7.5 (Schema.org Person + Breadcrumb).
  - Story 3.5 (homélies — liste filtrable par auteur prêtre).
- **Couplages** :
  - Story 7.6 (page paroisse — embed mini-card équipe).
  - Story 7.10 (page équipe trombinoscope — consomme les profils publics).
  - Story 7.4 (sitemap-equipe.xml).
  - Story 6.8 (modération — un profil signalé peut être verrouillé).
- **Source de vérité** : collection `Utilisateurs`. Cette story **ajoute** des champs si manquants pour publication (`publicProfile`, `jobTitle`, `ordre`/`affichageOrdre`, `paroissesContribOnProfile`, `secondaryPhotoUrl` éventuel — voir AC-1).
- **Hors-périmètre** :
  - Édition admin custom au-delà de l'UI profil self (story 6.1).
  - Messagerie directe vers prêtre (la messagerie privée existe, mais ce profil ne devient pas un endpoint messagerie ; on garde le contact via paroisse).

## Acceptance Criteria

1. **AC-1 — Schéma `Utilisateurs` étendu** :
   - Champs à ajouter (migration Payload + collection edit) :
     - `publicProfile` : `boolean`, default `false`. Si `true`, le profil est accessible en `/equipe/[slug]`. Pour les prêtres : default `true` (override seed). Pour autres rôles : default `false`.
     - `jobTitle` : `string` optionnel (ex. "Curé de Bethléem", "Vicaire", "Diacre permanent", "Responsable catéchèse EAP NDE"). Max 80 caractères.
     - `slug` : `string` unique, kebab-case, généré à partir du nom (story 6.1 ne le génère pas → migration : générer pour tous les users `publicProfile=true` à partir de `nom`).
     - `ordreAffichage` : `number`, default 100. Pour trier sur trombinoscope.
     - `categoriePastorale` : `'pretre' | 'diacre' | 'religieux' | 'eap' | 'laic' | null`. Détermine l'icône ou cartouche d'identification.
     - `bioPublique` : `string` (rich text minimal sanitize-html — réutilise le sanitize bio story 6.1). **Distinct** de `bio` privée. Si null → fallback `bio` (publique uniquement si publicProfile=true).
     - `dateOrdination` ou `dateMissionEap` : `string` (date YYYY-MM-DD), affiché optionnellement.
     - `paroissesAffichagePublic` : relation multiple → `Paroisses` (peut être différent de `paroissesContrib`). Si null → utiliser `paroisse` + `paroissesContrib` fallback.
   - **Migration Payload** : `migrations/<timestamp>-add-public-profile-fields.ts` qui ajoute ces colonnes et set `publicProfile=true` pour tous les `role='pretre'`.
   - **Access control update** :
     - Champ `publicProfile` visible et éditable par `super-admin` et `moderateur` uniquement (les prêtres eux-mêmes peuvent y toucher via UI profil mais avec confirmation).
     - `slug` : généré au create + lock (comme paroisses).
     - `jobTitle` : éditable par self + super-admin.
   - **Backfill seed** : si seed prod existant pour curés des 5 paroisses, ce champ est rempli (cf. story 9.8 — on documente la dépendance).

2. **AC-2 — Route `/equipe/[slug]`** :
   - Fichier : `app/(frontend)/equipe/[slug]/page.tsx`.
   - SSR statique avec `generateStaticParams` listant les slugs `publicProfile=true` au build (cache 1h via `revalidate: 3600`).
   - 404 si :
     - Slug inconnu.
     - User existe mais `publicProfile=false`.
     - User `archived=true`.
     - User `suspendedUntil > now` (suspension active — masque le profil).
   - **Pas de 410** (gone) sauf si on souhaite indiquer une suppression définitive — pour l'instant, `archived` → 404.

3. **AC-3 — Structure de la page** :
   1. **Hero profil** : layout 2 col desktop (avatar large à gauche, identité à droite), 1 col mobile (avatar en haut).
      - Avatar : `<UserAvatar size="xl" user={...}>` (96 px mobile, 160 px desktop).
      - Identité :
        - H1 nom complet (Playfair 36 px).
        - Sous-titre fonction `jobTitle` (Geist 18 px italic).
        - Cartouche paroisse(s) : pilule(s) cliquable(s) → `/paroisses/<slug>`.
        - Date ordination/mission (si remplie) en discret : `« Ordonné prêtre en 2014 »` ou `« Membre EAP NDE depuis 2022 »`.
   2. **Bio publique** : `<BioPubliqueRenderer>` — réutilise la sanitize bio story 6.1.
   3. **Champs custom publics** : seuls champs dans une **liste blanche** (`competences`, `disponibilites`, `instagram` (préfixe `@`), `mission_eap`, `fonction_eap`) sont affichés sur le profil public. Les autres `champsCustom` (ex. téléphone perso) sont **masqués** par défaut. La liste blanche est dans `lib/profile/public-custom-fields.ts`.
   4. **Si rôle pretre** : section "Dernières homélies" — 3 dernières homélies de l'auteur (helper `lib/equipe/get-homelies-by-author.ts`). Card de teaser + lien vers `/prier/homelies/<slug>`.
   5. **Section "Dernières annonces"** : 3 dernières annonces dont l'auteur (`Annonces.author == userId`). Pour `pretre` et `contributeur`. Si aucune → skip section.
   6. **CTA contact** : bloc `<EapPublicContact>` :
      - Si `categoriePastorale === 'pretre'` :
        - Bouton primaire `« Joindre <prénom> via sa paroisse »` → ouvre `mailto:<paroisse.email>` (paroisse principale).
        - Bouton secondaire `« Téléphone paroisse — <paroisse.telephone> »` → `tel:`.
      - Sinon (`eap`, `diacre`, etc.) :
        - Bouton primaire `« Écrire à l'équipe pastorale »` → `mailto:<paroisse.email>?subject=Demande%20pour%20<prénom>`.
      - **JAMAIS** d'email/tel personnel.
   7. **Lien retour** : `« ← Voir toute l'équipe »` → `/equipe`.
   8. **Footer** commun.

4. **AC-4 — Bio publique — pipeline** :
   - Côté édition (`/parametres/profil`, story 6.1) :
     - Ajouter un toggle "Profil public" (lit/écrit `publicProfile`).
     - Ajouter un champ "Biographie publique" (distinct de la bio privée) — utilise le même `<BioEditor>` story 6.1.
     - Ajouter "Fonction" (`jobTitle`) — input texte 80 char max.
   - **Modifier** la page profil (story 6.1) pour exposer ces 3 champs additionnels si l'utilisateur a un rôle `pretre` / `contributeur` / `super-admin` / `moderateur`. Pour les autres rôles, ces champs sont masqués (option non offerte).
   - **API** : étendre `PATCH /api/profile/me` (story 6.1) pour accepter `publicProfile`, `bioPublique`, `jobTitle` avec validation Zod stricte.
   - **Sanitize** : `bioPublique` passe par sanitize-html identique à `bio` (allowedTags p, br, a, em, strong, b, i, hyphen markdown).
   - **Audit log** : tout changement de `publicProfile` (true→false ou inverse) est tracé séparément (`action: 'profile.public_toggle'`).

5. **AC-5 — Génération du slug** :
   - Helper `lib/profile/generate-slug.ts` :
     - Input : nom complet.
     - Output : slug kebab-case ASCII, sans diacritiques (transliteration via `lib/utils/slugify.ts` à vérifier — réutilise existant si présent).
     - Unicité : si collision (`pere-jean-dupont` existe déjà) → suffix `-2`, `-3`, etc.
   - Slug est généré **une fois** au moment de la première activation `publicProfile=true`. Lock après (ne change plus, même si `nom` change — pour préserver URLs SEO).
   - Hook Payload `beforeChange` sur `Utilisateurs` : si `publicProfile` passe de `false` à `true` ET `slug` est null → générer.
   - Migration backfill : générer slugs pour tous `role='pretre'` ayant `publicProfile=true` (typiquement ~ 5 prêtres).

6. **AC-6 — Métadonnées et SEO** :
   - `generateMetadata` :
     - Title : `« <nom> — <jobTitle> — Paroisse Nîmes Sud-Ouest »` (max 60).
     - Description : `<bioPublique.slice(0,150)>...` ou fallback `« <nom>, <jobTitle> à la paroisse <paroisse>. »`.
     - Canonical : `/equipe/<slug>`.
     - OG image : `photoUrl` recadré 1200×630 ou `photoSaintSlug` rendu → image PNG correspondante (si pas dispo, Branding default).
   - Schema.org `Person` (helper story 7.5) + `BreadcrumbList` (`Accueil > Équipe > <nom>`).
   - `<meta name="robots" content="index, follow">` sauf si `publicProfile=false` (404 — pas d'indexation).

7. **AC-7 — A11y AAA** :
   - `<h1>` unique : nom complet.
   - Landmarks `<main>`, `<aside>` pour contact.
   - Photo : `<img alt="Photo de <nom>">` ou si avatar saint `alt="Avatar de <saint>"`.
   - Sections `<section aria-labelledby>`.
   - Cartouche paroisse : `<Link aria-label="Voir la paroisse <nom>">`.
   - Contraste 7:1.
   - Test axe AAA.
   - Navigation clavier complète.

8. **AC-8 — Performance** :
   - LCP ≤ **1.5 s** (page textuelle + avatar).
   - CLS ≤ **0.02**.
   - Bundle delta ≤ **3 kB gzip**.
   - Avatar `next/image` priority sur hero ; teasers homélies/annonces `lazy`.

9. **AC-9 — Tests** :
   - **Unit** `lib/profile/generate-slug.test.ts` :
     - Diacritiques (Père Jérôme Réau → `pere-jerome-reau`).
     - Collision suffix.
     - Idempotence.
   - **Unit** `lib/equipe/get-homelies-by-author.test.ts` :
     - Top 3 homélies récentes.
     - Exclut drafts.
     - Vide → tableau vide.
   - **Component** `components/equipe/eap-public-contact.test.tsx` :
     - 2 variants (prêtre vs EAP).
     - Email subject prefilled.
   - **API** `tests/integration/api/profile-me-public.test.ts` :
     - PATCH `publicProfile: true` → OK + slug généré.
     - PATCH `publicProfile: true` puis `false` → slug conservé en DB mais page renvoie 404.
     - PATCH `bioPublique: '<script>alert(1)</script>'` → sanitize OK.
   - **Integration** `tests/integration/equipe-detail.test.ts` :
     - GET `/equipe/pere-jean-dupont` → 200 (pretre seed).
     - GET `/equipe/inexistant` → 404.
     - GET d'un utilisateur `publicProfile=false` → 404.
   - **Playwright** `tests/e2e/equipe-detail.spec.ts` :
     - Ouvrir profil prêtre → axe AAA.
     - Lien paroisse fonctionne.
     - CTA mailto fonctionne.
     - Homélies récentes affichées.
     - 404 sur profil non publié.
     - Test mobile + desktop.

10. **AC-10 — Documentation** :
    - `docs/architecture/equipe-profile.md` :
      - Schéma `Utilisateurs` étendu.
      - Politique slug (lock).
      - Politique liste blanche champs custom publics.
      - Politique contact (jamais d'email perso).
      - Workflow activation profil public + audit.
    - ADR : « Pourquoi pas messagerie privée publique sur profil EAP » (justification : opt-in messagerie via paroisse, anti-spam, RBAC).

## Tasks / Subtasks

- [x] **Task 1 — Migration schéma** (AC #1, #5)
  - [x] 1.1 Étendre `collections/Utilisateurs.ts` (5+ nouveaux champs).
  - [x] 1.2 Migration Payload `migrations/<timestamp>-add-public-profile.ts`.
  - [x] 1.3 Hook `beforeChange` génère slug si `publicProfile` true et slug null.
  - [x] 1.4 Access control champs sensibles (cf. AC-1).
  - [x] 1.5 `pnpm payload generate:types` post-migration (types mis à jour manuellement ; régénération auto impossible dans l'environnement).
  - [x] 1.6 Backfill seed prêtres existants (publicProfile=true + slug).

- [x] **Task 2 — Helpers** (AC #5, AC #3)
  - [x] 2.1 `lib/profile/generate-slug.ts`.
  - [x] 2.2 `lib/equipe/get-by-slug.ts`.
  - [x] 2.3 `lib/equipe/get-homelies-by-author.ts`.
  - [x] 2.4 `lib/equipe/get-annonces-by-author.ts`.
  - [x] 2.5 `lib/profile/public-custom-fields.ts` (liste blanche).

- [x] **Task 3 — Composants** (AC #3, #4)
  - [x] 3.1 `components/equipe/eap-hero.tsx`.
  - [x] 3.2 `components/equipe/eap-public-contact.tsx` (2 variants).
  - [x] 3.3 `components/equipe/eap-bio-renderer.tsx`.
  - [x] 3.4 `components/equipe/eap-recent-homelies.tsx`.
  - [x] 3.5 `components/equipe/eap-recent-annonces.tsx`.

- [x] **Task 4 — Extension page profil self** (AC #4)
  - [x] 4.1 Étendre `app/(frontend)/parametres/profil/page.tsx` + `profile-form.tsx` avec champs publicProfile / bioPublique / jobTitle.
  - [x] 4.2 Étendre `PATCH /api/profile/me` schema Zod.
  - [x] 4.3 Audit log dédié `profile.public_toggle`.
  - [x] 4.4 UI conditionnelle selon rôle (masque champs si rôle simple).

- [x] **Task 5 — Page `/equipe/[slug]`** (AC #2, #6)
  - [x] 5.1 `app/(frontend)/equipe/[slug]/page.tsx`.
  - [x] 5.2 `generateStaticParams`.
  - [x] 5.3 `generateMetadata` + Schema Person + Breadcrumb (story 7.5).
  - [x] 5.4 404 logic.

- [x] **Task 6 — Tests** (AC #9)
  - [x] 6.1 Unit slug.
  - [x] 6.2 Unit homelies/annonces by author.
  - [x] 6.3 Component contact + variants.
  - [x] 6.4 API extension PATCH /me.
  - [x] 6.5 Integration GET routes (4 cas).
  - [x] 6.6 Playwright + axe.

- [x] **Task 7 — Documentation** (AC #10)
  - [x] 7.1 `docs/architecture/equipe-profile.md`.
  - [x] 7.2 ADR messagerie privée vs publique.

## Dev Notes

### Génération de slug — préserver l'historique

Si un utilisateur change de nom (mariage par ex.), le slug **ne change pas**. C'est volontaire pour préserver les URLs déjà partagées et le SEO. Si l'utilisateur souhaite changer son slug → demande explicite à un super-admin (manuel, action rare).

### Liste blanche champs custom publics

```ts
export const PUBLIC_CUSTOM_FIELDS = [
  'competences',
  'disponibilites',
  'instagram',
  'mission_eap',
  'fonction_eap',
  'site_personnel',     // ajouter si présent
] as const

export function filterPublicCustom(champsCustom: Record<string,string> | null) {
  if (!champsCustom) return {}
  return Object.fromEntries(
    Object.entries(champsCustom).filter(([k]) => (PUBLIC_CUSTOM_FIELDS as readonly string[]).includes(k))
  )
}
```

Le téléphone personnel ou l'adresse perso, même mis par l'utilisateur, ne fuiteront pas sans add explicite à la whitelist (anti-erreur RGPD).

### Pourquoi `dateOrdination` séparé ?

Information éditoriale utile pour les profils prêtres (transparence sur l'expérience). Volontaire, optionnel. Affichage discret. Pas requis pour validation profil.

### Pièges à éviter

- ❌ Ne **PAS** afficher `email` perso ni `pushSubscription`.
- ❌ Ne **PAS** générer le slug à partir de l'email (PII leak).
- ❌ Ne **PAS** permettre l'édition publicProfile sans demande explicite (toggle confirmé).
- ❌ Ne **PAS** rendre `champsCustom` brut — passer par filterPublicCustom.
- ❌ Ne **PAS** indexer (`robots: index`) si publicProfile=false.
- ⚠️ Si user supprimé/archivé (story 6.7), la page bascule en 404. Pas de "tombstone" SEO (gone) sauf si demandé.
- ⚠️ Le slug est unique en base — l'index DB doit le garantir (migration crée index `UNIQUE`).

### Project Structure Notes

```
collections/Utilisateurs.ts                        (ÉTENDU)
migrations/<timestamp>-add-public-profile.ts       (nouveau)
app/(frontend)/equipe/[slug]/page.tsx              (nouveau)
app/(frontend)/parametres/profil/page.tsx          (ÉTENDU)
app/(frontend)/parametres/profil/profile-form.tsx  (ÉTENDU)
app/api/profile/me/route.ts                        (ÉTENDU — schema Zod)
components/equipe/
  eap-hero.tsx                                     (nouveau)
  eap-public-contact.tsx                           (nouveau)
  eap-bio-renderer.tsx                             (nouveau)
  eap-recent-homelies.tsx                          (nouveau)
  eap-recent-annonces.tsx                          (nouveau)
lib/profile/
  generate-slug.ts                                 (nouveau)
  public-custom-fields.ts                          (nouveau)
lib/equipe/
  get-by-slug.ts                                   (nouveau)
  get-homelies-by-author.ts                        (nouveau)
  get-annonces-by-author.ts                        (nouveau)
docs/architecture/equipe-profile.md                (nouveau)
docs/decisions/ADR-037-messagerie-vs-public-profile.md
tests/unit/lib/profile/generate-slug.test.ts
tests/unit/lib/equipe/*.test.ts
tests/unit/components/equipe/*.test.tsx
tests/integration/api/profile-me-public.test.ts
tests/integration/equipe-detail.test.ts
tests/e2e/equipe-detail.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts] — collection actuelle.
- [Source: Story 1.7 — RBAC].
- [Source: Story 6.1 — page profil].
- [Source: Story 6.6 — privacy prefs].
- [Source: Story 6.8 — modération suspendedUntil].
- [Source: Story 6.7 — archived/suppression].
- [Source: Story 7.5 — Schema Person + Breadcrumb].

### Library/Framework Requirements

- Aucune nouvelle dépendance.

### Testing Requirements

- Vitest + Testing Library.
- Playwright Mobile + Desktop.
- axe AAA.
- Coverage ≥ **88 %** sur lib/profile/* delta + composants equipe/*.

## Security Requirements

- **Anti-PII leak** : whitelist champs custom publics strict.
- **Anti-IDOR** : page `/equipe/[slug]` filtre `publicProfile=true` côté serveur, ne fait jamais confiance au query.
- **Anti-CSRF** : PATCH `/api/profile/me` Origin check (déjà story 6.1).
- **Audit log** : `profile.public_toggle` dédié pour traçabilité RGPD.
- **Suspension respectée** : si `suspendedUntil > now`, profil retourne 404.
- **CSP** : pas de nouvelle source.
- **Privacy** : pas de email/tel perso. Toujours via paroisse.

## Performance Budget

- LCP ≤ 1.5 s.
- Bundle delta ≤ 3 kB.
- CLS ≤ 0.02.

## Observability Requirements

- Pino logs :
  - `equipe.profile_view` `{ slug, durationMs }` (debug).
  - `equipe.public_toggle` `{ userId, oldValue, newValue }` (info).
- Plausible :
  - `Equipe Profile Viewed` `{ slug }`.
  - `Equipe Contact Click` `{ slug, method }`.
  - `Equipe Profile Public Toggled` `{ newValue }`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Migration appliquée (preview)
- [ ] `pnpm payload generate:types` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] PATCH publicProfile testé happy + edge

**A11y**
- [ ] axe AAA 0 violation
- [ ] Avatar alt correct
- [ ] Lien retour focusable

**Performance**
- [ ] LCP ≤ 1.5 s
- [ ] Bundle ≤ 3 kB

**Sécurité**
- [ ] Whitelist champs custom publics
- [ ] 404 si publicProfile=false
- [ ] Audit log toggle
- [ ] Aucun email perso exposé

**SEO**
- [ ] Schema Person + Breadcrumb (Rich Results Test)
- [ ] Sitemap référencé (story 7.4)

**Architecture**
- [ ] `docs/architecture/equipe-profile.md` complet
- [ ] ADR messagerie

**Documentation**
- [ ] PR : capture profil prêtre + EAP mobile + desktop + page profil édition étendue
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
Kimi 2.6

### Debug Log References
- `payload generate:types` impossible dans l'environnement (EROFS pnpm + EROFS tmp). Types mis à jour manuellement dans `payload-types.ts`.
- `vitest` impossible dans l'environnement (EBADF bad file descriptor). Tests écrits et prêts à exécuter manuellement.

### Completion Notes List
- [x] Fichiers créés et modifiés pour l'ensemble des AC 1–10.
- [x] Schéma `Utilisateurs` étendu avec 8 nouveaux champs + hook slug + migration backfill prêtres.
- [x] API `/api/profile/me` étendue avec validation rôle staff, sanitize bioPublique, audit log public_toggle.
- [x] Page `/equipe/[slug]` avec SSR statique, SEO (Schema.org Person + Breadcrumb), 404 si profil non public.
- [x] Tests unitaires, composant, intégration et E2E rédigés.

### File List
**Nouveaux :**
- `lib/profile/generate-slug.ts`
- `lib/profile/public-custom-fields.ts`
- `lib/equipe/get-by-slug.ts`
- `lib/equipe/get-homelies-by-author.ts`
- `lib/equipe/get-annonces-by-author.ts`
- `components/equipe/eap-hero.tsx`
- `components/equipe/eap-public-contact.tsx`
- `components/equipe/eap-bio-renderer.tsx`
- `components/equipe/eap-recent-homelies.tsx`
- `components/equipe/eap-recent-annonces.tsx`
- `app/(frontend)/equipe/[slug]/page.tsx`
- `migrations/20260512_120000_add_public_profile_fields.ts`
- `tests/unit/lib/profile/generate-slug.test.ts`
- `tests/unit/lib/equipe/get-homelies-by-author.test.ts`
- `tests/unit/components/equipe/eap-public-contact.test.tsx`
- `tests/integration/api/profile-me-public.test.ts`
- `tests/integration/equipe-detail.test.ts`
- `tests/e2e/equipe-detail.spec.ts`
- `docs/architecture/equipe-profile.md`
- `docs/decisions/ADR-037-messagerie-vs-public-profile.md`

**Modifiés :**
- `collections/Utilisateurs.ts` — nouveaux champs + hook beforeChange slug
- `lib/payload/access.ts` — `fieldSelfOrSuperAdmin`
- `lib/profile/profile-schema.ts` — `bioPublique`, `jobTitle`, `publicProfile`
- `lib/profile/serialize-profile.ts` — sérialisation nouveaux champs
- `app/api/profile/me/route.ts` — validation staff, sanitize bioPublique, audit log toggle
- `app/(frontend)/parametres/profil/profile-form.tsx` — section Profil public conditionnelle
- `payload-types.ts` — champs `Utilisateur` et `UtilisateursSelect` mis à jour
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — statut → review

### Review Findings
_À remplir lors de la revue_

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
- 2026-05-12 : Implémentation complète (tasks 1–7) + tests + docs.
