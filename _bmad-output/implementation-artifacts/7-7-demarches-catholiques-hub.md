# Story 7.7 : Page « Démarches catholiques » hub (baptême, première communion, confession, mariage, obsèques, première messe curieux)

Status: review

## Story

En tant que **paroissien — pratiquant régulier, occasionnel, recommençant ou parfaitement étranger à l'Église**,
je veux **trouver à `/demarches` un hub unique qui liste toutes les démarches sacramentelles et pastorales possibles (baptême, première communion, profession de foi, confirmation, confession, mariage, obsèques, accueil "première fois"), avec pour chacune un aperçu clair, le bon point de contact, et un lien vers une page détaillée**,
afin de **passer de "je me pose une question" à "je sais qui contacter" en moins de 60 secondes, sans jargon ecclésial qui exclurait les non-initiés**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.6 (paroisses + contact).
  - Story 7.5 (Schema.org FAQPage + Breadcrumb).
  - Story 7.6 (page paroisse — couplée via param `?paroisse=`).
  - Story 9.9 (page veille obsèques `06 08 93 81 07` — la démarche obsèques pointe ici).
- **Couplages** :
  - Story 7.8 (sous-pages détail démarches — cette story crée le hub, la 7.8 crée les sous-pages).
  - Story 7.1 (home a une card "Démarches" qui pointe ici).
  - Story 7.4 (sitemap référence cette page).
- **Source de vérité** :
  - Définition des démarches : **dans cette story** (TypeScript const exporté `lib/demarches/catalog.ts` — données structurées, multilingue prévu plus tard mais pour l'instant fr seulement).
  - Contacts : `Paroisses.telephone`, `Paroisses.email` (story 1.6), `Settings.urgencyPhone` (obsèques d'urgence), `Settings.dpoContact` (non utilisé ici).
- **Hors-périmètre** :
  - Création d'un système d'inscription en ligne aux préparations (futur — pas dans cette story).
  - Demande de baptême en ligne via formulaire (manuel via contact prêtre dans cette version).
  - Catéchèse multimodale (texte/vidéo) — pas couvert.

## Acceptance Criteria

1. **AC-1 — Catalogue des démarches** :
   - Fichier : `lib/demarches/catalog.ts`.
   - Type :
     ```ts
     export interface Demarche {
       slug: string                       // 'bapteme', 'premiere-communion', 'confession', 'mariage', 'obseques', 'premiere-fois', 'profession-de-foi', 'confirmation'
       titre: string                      // "Baptême"
       sousTitre: string                  // "Demander le baptême d'un enfant, d'un adulte, recevoir le sacrement"
       icone: 'water'|'bread'|'cross'|'rings'|'candle'|'door'|'dove'|'flame'  // pour SVG inline
       categorie: 'sacrement'|'pastoral'|'accueil'
       audience: ('enfant'|'adolescent'|'adulte'|'famille'|'endeuilles'|'curieux'|'tous')[]
       urgence: 'urgent'|'standard'       // obsèques = urgent
       resume: string                     // 2-3 lignes, langage simple
       prerequis: string[]                // bullets très courts (ex. "Avoir un parrain/marraine baptisé")
       parcours: { etape: string; description: string }[]  // 3-5 étapes, pédagogique
       quiContacter: 'pretre'|'eap'|'permanence'|'urgence-obseques'
       delaiTypique: string               // "Préparer 6 mois à l'avance"
       coutIndicatif: string | null       // "Offrande libre", "150€ environ pour mariage"
       documentsRequis: string[]          // 0-5 items
       liensComplementaires: { label: string; url: string; isExternal?: boolean }[]
       schemaFaq: { question: string; reponse: string }[]  // pour FAQPage (story 7.5)
       paroisseSpecifique?: Partial<Record<string, Partial<Demarche>>>  // overrides par slug paroisse
     }

     export const DEMARCHES: Demarche[] = [ /* 8 entrées canoniques */ ]
     ```
   - **Les 8 démarches** :
     1. **Baptême** (sacrement, enfant/adulte/famille).
     2. **Première communion** (sacrement, enfant).
     3. **Profession de foi** (pastoral, adolescent).
     4. **Confirmation** (sacrement, adolescent/adulte).
     5. **Confession (réconciliation)** (sacrement, tous).
     6. **Mariage** (sacrement, adulte).
     7. **Obsèques** (pastoral, endeuillés, **urgent**).
     8. **Première fois / curieux** (accueil, curieux) — démarche d'accueil pour quelqu'un qui n'a jamais mis les pieds dans une église, qui se pose des questions, ou qui revient après un long éloignement.
   - Contenu **rédigé avec exigence pastorale** : langage non excluant, formules accueillantes, JAMAIS de "vous devez", privilégier "tu peux", "il est possible de", "n'hésite pas". Tutoiement assumé (cohérent avec le reste de l'app — cf. design.md / CLAUDE.md).
   - **Validation** : Zod schema `lib/demarches/schema.ts` qui valide la const au démarrage de l'app (test unit).
   - **Versioning** : ajouter un champ `version` global et **incrémenter** à chaque édition du catalogue (1.0 initial).

2. **AC-2 — Route `/demarches`** :
   - Fichier : `app/(frontend)/demarches/page.tsx`.
   - SSR static (`revalidate: 86400` — 24h, contenu très stable).
   - `generateMetadata` (helper story 7.5) :
     - Title: `« Démarches catholiques — Baptême, mariage, obsèques, confession — Nîmes Sud-Ouest »` (max 60).
     - Description: `« Baptême, première communion, mariage, obsèques, confession, première fois à l'église : voici comment commencer une démarche dans nos 5 paroisses du Nîmes Sud-Ouest. »` (max 160).
     - OG image: Branding default (sauf si Branding a une image dédiée "demarches").
   - Schema.org `BreadcrumbList` + ItemList des 8 démarches + FAQPage (compilation des `schemaFaq` de toutes les démarches — peut être splitté en sous-pages si > 30 questions ; ici probablement OK).

3. **AC-3 — Structure de la page** :
   1. **Hero** : titre H1 `« Les démarches catholiques »` + sous-titre `« Sacrements, accueil, écoute : trouve la bonne porte d'entrée. »` + accent doux liturgique.
   2. **Carte d'orientation rapide** : sélection conversationnelle façon FAQ — `« Que cherches-tu ? »` avec 4 boutons radio (`pour mon enfant`, `pour un proche décédé`, `pour moi (sacrement)`, `je découvre`). Au clic, scroll smooth vers la section correspondante (filtrage **visuel** — pas de URL change, mais focus management correct).
   3. **Cartes démarches** : grid 1 col mobile / 2 cols tablet / 3 cols desktop. Chaque card = `<DemarcheCard>`.
   4. **Bloc "Tu ne trouves pas ?"** : encart final avec contact général (téléphone permanence + email permanent) + lien vers `/equipe` pour identifier la bonne personne.
   5. **FAQ commune** : section accordion "Questions fréquentes" (compile 6-8 questions transverses : "Faut-il être baptisé pour…", "Combien coûte…", "Suis-je obligé d'habiter la paroisse…", etc.).
   6. **Footer** : `<SiteFooter>` story 7.1.

4. **AC-4 — `<DemarcheCard>`** :
   - Composant `components/demarches/demarche-card.tsx`.
   - Layout : icône SVG inline 32 px en haut à gauche + titre + sousTitre + tags audience (chips) + délai indicatif (label discret bas-droite) + bouton/lien "En savoir plus →".
   - Card cliquable entière → `/demarches/<slug>?paroisse=<slug-paroisse>` (préserver le query param si l'utilisateur arrive depuis `/paroisses/[slug]`).
   - Mode "urgent" (obsèques) : accent rouge subtil + badge `« Urgence — 06 08 93 81 07 »` directement visible (pas besoin de cliquer).
   - Hover : `transform: translateY(-2px) ; box-shadow: ...`. Disabled sous `prefers-reduced-motion`.
   - Aria-label : `« Démarche: <titre>. <sousTitre>. Délai typique <délai>. »`.
   - Bouton "En savoir plus" focus-visible.

5. **AC-5 — Pré-filtrage par paroisse via query `?paroisse=`** :
   - Si `?paroisse=<slug>` est présent :
     - Bandeau en haut : `« Démarches pour la paroisse <nom>. Le contact prêtre sera adapté. »` + lien "voir toutes les démarches sans filtre".
     - Tous les liens "En savoir plus" propagent le query `?paroisse=<slug>` vers la sous-page.
   - Si absent :
     - Aucun bandeau.
     - Les sous-pages (story 7.8) afficheront un sélecteur de paroisse en haut pour permettre à l'utilisateur de choisir.

6. **AC-6 — Section "Tu ne trouves pas ?"** :
   - Composant `<DemarcheNotSureBlock>` :
     - Texte empathique : `« Tu ne sais pas quelle démarche correspond à ta situation ? Tu peux nous écrire ou appeler — quelqu'un te répondra. »`.
     - 2 CTA :
       1. `« Écrire au prêtre »` → `mailto:<paroisse.email ?? Settings.urgencyContact>` (si on a `?paroisse=` on cible cette paroisse).
       2. `« Appeler la permanence »` → `tel:<paroisse.telephone ?? Settings.urgencyPhone>` (libellé heures permanence si stockées dans `paroisse.description` ou `Settings.permanenceLabel` à ajouter — **si pas existant**, écrire en TODO dans story 9.x et utiliser fallback "Lun–Ven 9h-12h").
   - Aucune information personnelle leak (pas d'email/tel curé individuel).

7. **AC-7 — FAQ commune** :
   - `<FaqAccordion>` (composant à créer si absent : `components/ui/faq-accordion.tsx` — Headless UI Disclosure ou shadcn/ui Accordion).
   - 6-8 questions transverses **rédigées dans cette story** (contenu littéraire, à valider avec le prêtre référent du diocèse en post-launch — pour l'instant rédaction soignée par dev) :
     1. « Faut-il être baptisé pour entrer dans une église ? » → Non.
     2. « Combien coûte un sacrement ? » → Offrande libre, pas un tarif.
     3. « Suis-je obligé d'habiter dans la paroisse pour faire baptiser mon enfant ici ? » → Non, mais préférence locale + lien diocèse.
     4. « Que faire si je n'ai pas tous les papiers requis ? » → Contacter avant tout.
     5. « Mes enfants ne sont pas baptisés, mais je veux qu'ils participent à la catéchèse — c'est possible ? » → Oui.
     6. « Je suis remarié civilement / en union libre / divorcé — puis-je communier ? » → Renvoyer vers entretien personnel avec le prêtre (sujet sensible).
     7. « Je suis hospitalisé, comment recevoir un sacrement à l'hôpital ? » → Contacter aumônerie ou paroisse.
     8. « Je veux devenir catholique, par où commencer ? » → Catéchuménat, lien diocèse.
   - Chaque réponse 3-5 lignes max, langage simple, sans jargon, ton accueillant.
   - Schema FAQPage généré à partir de ces 8 Q/R + concat des `schemaFaq` de chaque démarche (limit 50 pour pas saturer JSON-LD).

8. **AC-8 — A11y AAA** :
   - `<h1>` unique : "Les démarches catholiques".
   - Landmarks : `<main>`, `<section>` pour chaque bloc.
   - FAQ accordion : `<button aria-expanded>` + `<section aria-controls>` (panel id ↔ button aria-controls).
   - Carte d'orientation rapide : `<fieldset>` + `<legend>` + `<input type="radio">` (sémantique propre).
   - Scroll smooth focus-aware : après clic radio, focus déplacé sur le premier `<DemarcheCard>` de la catégorie ciblée.
   - Contraste 7:1 partout y compris chips audience.
   - Test axe AAA : 0 violation.
   - Test navigation clavier : Tab dans l'ordre, Enter sur cards, accordion FAQ pilotable au clavier (Up/Down + Home/End).
   - Test lecteur d'écran : annoncer les démarches, le délai, l'urgence pour obsèques.

9. **AC-9 — Performance** :
   - LCP mobile ≤ **1.5 s** (page principalement statique, peu d'images).
   - CLS ≤ **0.02**.
   - Bundle delta ≤ **5 kB gzip** (FAQ accordion + DemarcheCard).
   - SVG icons inline (≤ 1 kB chacun, 8 icônes = ~ 6 kB).
   - Catalogue tree-shake friendly : importer uniquement `DEMARCHES` (pas d'effet de bord).

10. **AC-10 — Internationalisation future** :
    - Le catalogue est en français uniquement, **mais** structurer en `{ fr: '...', en: '...' }` ? **Non** dans cette story (pas demandé, complexifie). Documenter en tête de `catalog.ts` que pour i18n, refactor sera nécessaire.

11. **AC-11 — Tests** :
    - **Unit** `lib/demarches/schema.test.ts` :
      - Catalogue valide Zod (toutes entrées passent).
      - Slugs uniques.
      - 8 démarches présentes.
      - Aucune `quiContacter` invalide.
    - **Component** `components/demarches/demarche-card.test.tsx` :
      - Rendu de chaque variant (urgent, standard).
      - Aria-label correct.
      - Lien construit avec query paroisse.
    - **Integration** `tests/integration/demarches-page.test.ts` :
      - GET `/demarches` → 8 cards.
      - GET `/demarches?paroisse=bethleem` → bandeau + liens propagés.
    - **Playwright** `tests/e2e/demarches.spec.ts` :
      - Ouvrir `/demarches` → 8 cards.
      - Cliquer card "Baptême" → arrive sur `/demarches/bapteme`.
      - Carte d'orientation rapide → scroll vers bonne section.
      - FAQ accordion ouvre/ferme au clic et clavier.
      - axe AAA.
      - Test parametric : Mobile Chrome + Desktop.

12. **AC-12 — Documentation** :
    - `docs/architecture/demarches.md` :
      - Structure du catalogue.
      - Politique éditoriale (ton accueillant, langage simple, pas de jargon).
      - Procédure pour ajouter une démarche (modifier `catalog.ts`, créer une sous-page story 7.8).
      - Procédure pour modifier une réponse FAQ (versioning).
    - ADR : « Pourquoi catalogue TS const et pas collection Payload » (justification : contenu très stable, édité rarement, pas besoin d'UI admin pour 8 entrées).

## Tasks / Subtasks

- [x] **Task 1 — Catalogue** (AC #1)
  - [x] 1.1 `lib/demarches/catalog.ts` (8 entrées rédigées).
  - [x] 1.2 `lib/demarches/schema.ts` (Zod).
  - [x] 1.3 Test catalogue valide.
  - [x] 1.4 `lib/demarches/get-contact-for-paroisse.ts` (helper qui résout `quiContacter` → coords selon paroisse).

- [x] **Task 2 — Composants** (AC #4, #6, #7)
  - [x] 2.1 `components/demarches/demarche-card.tsx`.
  - [x] 2.2 `components/demarches/demarche-icon.tsx` (8 SVG inline).
  - [x] 2.3 `components/demarches/orientation-quick-picker.tsx`.
  - [x] 2.4 `components/demarches/not-sure-block.tsx`.
  - [x] 2.5 `components/ui/faq-accordion.tsx` (si non présent).

- [x] **Task 3 — Page hub** (AC #2, #3, #5)
  - [x] 3.1 `app/(frontend)/demarches/page.tsx`.
  - [x] 3.2 `generateMetadata` + Schema FAQPage + Breadcrumb (helpers 7.5).
  - [x] 3.3 Bandeau paroisse query.

- [x] **Task 4 — Tests** (AC #11)
  - [x] 4.1 Unit schema catalogue.
  - [x] 4.2 Component DemarcheCard + variants.
  - [x] 4.3 Integration.
  - [x] 4.4 Playwright + axe.

- [x] **Task 5 — Documentation** (AC #12)
  - [x] 5.1 `docs/architecture/demarches.md`.
  - [x] 5.2 ADR catalogue TS.

## Dev Notes

### Rédaction du contenu : ton et exigence

- Tutoiement assumé partout (cohérent avec le ton de l'app).
- Pas de "vous devez", "il faut" → préférer "il est possible de", "tu peux".
- Pas de jargon : "réconciliation" et "confession" cohabitent, on explique.
- Inclusivité : "tu te poses des questions, c'est très bien" pour la démarche "première fois".
- Validation : faire relire par un prêtre EAP **post-implémentation** (story 9.x feedback), mais pas pré-requis pour cette story (le contenu doit être correct mais pas figé).

### Pourquoi const TS et pas collection Payload ?

8 entrées, contenu très stable (sacrements de l'Église ne changent pas), édition rare. Une collection Payload imposerait :
- UI admin à concevoir (Lexical pour `resume`, `parcours`, etc.).
- Migration DB.
- Cache invalidation.
- Risques d'incohérence si un contributeur édite mal.

Const TS = changement = PR git = traçabilité parfaite + review. ADR à écrire.

### `paroisseSpecifique` overrides

Exemple : Caissargues peut avoir un délai différent pour mariages. Le helper `getDemarcheForParoisse(slug, paroisseSlug)` merge `DEMARCHES[i]` avec `DEMARCHES[i].paroisseSpecifique[paroisseSlug]`. Si pas d'override → renvoie l'entry pure.

### FAQ accordion : composant maison vs shadcn/ui

shadcn/ui Accordion = Radix UI sous le capot = bon a11y. Vérifier si shadcn/ui Accordion est installé dans `components/ui/`. Si oui, l'utiliser. Sinon, créer un wrapper minimal avec Radix Disclosure ou pur HTML détails/summary (limite : pas d'animation contrôlable). Préférer Radix.

### Pièges à éviter

- ❌ Ne **PAS** afficher des prix fixes pour sacrements (Église ne tarif pas — offrande libre).
- ❌ Ne **PAS** demander une "demande en ligne" sans implémenter le système — fait perdre des gens.
- ❌ Ne **PAS** afficher le numéro de l'urgence obsèques comme un téléphone classique : badge urgent visible immédiatement.
- ❌ Ne **PAS** mettre 30+ questions FAQ JSON-LD (Google peut tronquer ou désindexer).
- ⚠️ Toujours utiliser tel: ou mailto: pour les contacts (pas un formulaire local — KISS).
- ⚠️ Si une démarche n'a pas de `prerequis` (ex. confession), laisser tableau vide, ne pas omettre champ.

### Project Structure Notes

```
app/(frontend)/demarches/page.tsx                  (nouveau)
components/demarches/
  demarche-card.tsx                                (nouveau)
  demarche-icon.tsx                                (nouveau, 8 SVG)
  orientation-quick-picker.tsx                     (nouveau)
  not-sure-block.tsx                               (nouveau)
components/ui/
  faq-accordion.tsx                                (nouveau si absent)
lib/demarches/
  catalog.ts                                       (nouveau, 8 entrées)
  schema.ts                                        (Zod)
  get-contact-for-paroisse.ts                      (nouveau)
docs/architecture/demarches.md                     (nouveau)
docs/decisions/ADR-036-demarches-catalogue-ts.md
tests/unit/lib/demarches/catalog.test.ts
tests/unit/components/demarches/*.test.tsx
tests/integration/demarches-page.test.ts
tests/e2e/demarches.spec.ts
```

### References

- [Source: collections/Paroisses.ts] — contact paroisse.
- [Source: globals/Settings.ts] — `urgencyPhone`, `urgencyLabel`.
- [Source: Story 7.5] — helpers Schema.org FAQPage + Breadcrumb.
- [Source: Story 7.8 — sous-pages détail démarches (consommatrice)].
- [Source: design.md] — tokens couleur urgent/standard.

### Library/Framework Requirements

- Pas de nouvelle dépendance.
- Réutiliser shadcn/ui Accordion si présent (alternative : Radix UI direct).

### Testing Requirements

- Vitest + Testing Library.
- Playwright Mobile + Desktop.
- axe AAA.
- Coverage ≥ **88 %** sur `lib/demarches/*`, `components/demarches/*`.

## Security Requirements

- **Anti-XSS** : catalog est const TS, pas user-input. Mais si paroisse contact email/tel mal formaté → sanitize avant `mailto:` (regex strict).
- **CSP** : `tel:` et `mailto:` autorisés.
- **Privacy** : pas de mail individuel curé sans consentement.
- **Anti-darkpattern** : info "offrande libre" claire, jamais de tarification cachée.

## Performance Budget

- LCP ≤ 1.5 s.
- CLS ≤ 0.02.
- Bundle delta ≤ 5 kB.

## Observability Requirements

- Pino logs :
  - `demarches.page_view` `{ paroisseSlug?, durationMs }` (debug).
- Plausible :
  - `Demarches Hub Viewed` `{ paroisse? }`.
  - `Demarche Card Clicked` `{ demarche }`.
  - `Demarche FAQ Opened` `{ question }`.
  - `Demarche Contact Click` `{ method: 'tel'|'mail', paroisse }`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] Catalogue Zod valide
- [ ] Playwright + axe AAA

**A11y**
- [ ] axe AAA 0 violation
- [ ] FAQ accordion clavier
- [ ] Carte d'orientation focus management
- [ ] Lecteur d'écran : urgence obsèques annoncée distinctement

**Performance**
- [ ] LCP ≤ 1.5 s
- [ ] Bundle ≤ 5 kB

**Contenu / pastoral**
- [ ] Ton accueillant, sans jargon, vérifié manuellement
- [ ] 8 démarches couvertes
- [ ] Obsèques marquée urgent avec numéro visible

**SEO**
- [ ] FAQPage JSON-LD valide Rich Results Test
- [ ] ItemList des démarches valide

**Architecture**
- [ ] `docs/architecture/demarches.md` complet
- [ ] ADR catalogue TS

**Documentation**
- [ ] PR : capture hub mobile + desktop + dark + light + état avec `?paroisse=bethleem` (8 captures)
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
Claude Opus 4.7 (1M context) — exécution via `/bmad-dev-story 7.7` le 2026-05-12.

### Debug Log References
- Vitest unit + integration (lib/demarches + components/demarches + components/ui/faq-accordion + tests/integration/demarches-page) : 41 tests verts.
- `pnpm exec tsc --noEmit -p tsconfig.json` : 0 erreur sur les fichiers ajoutés (les 3 erreurs résiduelles concernent `app/(frontend)/prier/homelies/[slug]/page.tsx` et `tests/unit/lib/seo/schema/build-breadcrumb.test.ts`, pré-existantes hors scope 7.7).
- `pnpm lint` : 0 erreur sur les fichiers ajoutés (vague de `eslint-disable` inutiles préexistants ailleurs non touchés).

### Completion Notes List
- Catalogue TS (`lib/demarches/catalog.ts`) avec 8 démarches rédigées au ton accueillant (tutoiement, langage simple, pas de jargon, jamais de tarif chiffré pour un sacrement).
- Validation Zod stricte sur le catalogue (`lib/demarches/schema.ts`) + tests unitaires couvrant slugs uniques, structure, urgent obsèques, pas de prix chiffré.
- Composants server-first pour les cards (perf), client only pour le picker et la FAQ (interactivité).
- Schema.org : `BreadcrumbList` + `ItemList` + `FAQPage` (concat hub FAQ + chaque `schemaFaq` de démarche, plafonné à 50 entrées comme recommandé par Google).
- Pré-filtrage `?paroisse=` strictement validé contre la liste blanche des 5 slugs (anti-XSS).
- Helper `getContactForDemarche` sanitize les tel/mail avant émission `tel:` / `mailto:`.
- ADR-036 + `docs/architecture/demarches.md` décrivent la décision catalog TS, la politique éditoriale et le versioning.
- Tests Playwright (`tests/e2e/demarches.spec.ts`) non exécutés ici (serveur Next requis) — couvrent rendering 8 cards, propagation paroisse, FAQ clavier, picker scroll/focus, JSON-LD parseable, axe WCAG AAA.
- Logger pino `demarches.page_view` câblé dans la page hub.

### File List

**Nouveaux :**
- `lib/demarches/catalog.ts`
- `lib/demarches/schema.ts`
- `lib/demarches/get-contact-for-paroisse.ts`
- `components/demarches/demarche-card.tsx`
- `components/demarches/demarche-icon.tsx`
- `components/demarches/orientation-quick-picker.tsx`
- `components/demarches/not-sure-block.tsx`
- `components/ui/faq-accordion.tsx`
- `app/(frontend)/demarches/page.tsx`
- `tests/unit/lib/demarches/catalog.test.ts`
- `tests/unit/lib/demarches/get-contact-for-paroisse.test.ts`
- `tests/unit/components/demarches/demarche-card.test.tsx`
- `tests/unit/components/ui/faq-accordion.test.tsx`
- `tests/integration/demarches-page.test.ts`
- `tests/e2e/demarches.spec.ts`
- `docs/architecture/demarches.md`
- `docs/decisions/ADR-036-demarches-catalogue-ts.md`

**Modifiés :**
- `_bmad-output/implementation-artifacts/7-7-demarches-catholiques-hub.md` (status, tasks, Dev Agent Record, Change Log)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (7-7 : ready-for-dev → in-progress → review)

### Review Findings
_À remplir lors de la revue_

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
- 2026-05-12 : Implémentation complète (Tasks 1-5) — catalogue 8 démarches TS+Zod, composants, page hub `/demarches`, tests (41 unit/integration), e2e Playwright, doc architecture + ADR-036.
