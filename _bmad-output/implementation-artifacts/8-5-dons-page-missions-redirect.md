# Story 8.5 : Page `/dons` — denier, quête, mission paroissiale, urgences caritatives, redirection officielle `donnons-gard-catholique.fr`, transparence et accessibilité

Status: done

## Story

En tant que **paroissien qui veut soutenir financièrement sa paroisse ou le diocèse (denier, quête en ligne, soutien d'une famille), ou en tant que personne extérieure qui découvre l'app et veut faire un don ponctuel sans devoir naviguer dans 4 sites web différents**,
je veux **arriver à `/dons` sur une page claire, sobre, sans dark pattern, qui explique en langage simple les différents canaux (denier diocésain, quête dominicale dématérialisée, missions paroissiales spécifiques, urgences caritatives), me donne le bon lien externe officiel (donnons-gard-catholique.fr pour le denier), m'indique le statut fiscal (66 % déductible), et garantit que mes données restent privées et ne soient jamais utilisées pour me solliciter par mail sans consentement explicite**,
afin de **maximiser la conversion des dons tout en respectant l'éthique catholique (offrande libre, jamais de pression), garantir la transparence sur l'utilisation des fonds, et préserver la confiance par une UX sans piège**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.5 (Settings global avec `dioceseDonationsUrl`).
  - Story 1.6 (Paroisses : contact).
  - Story 7.5 (Schema.org helpers — `BreadcrumbList`, `Organization`).
  - Story 9.7 (LegalTexts — Politique de confidentialité référencée).
- **Couplages** :
  - Story 8.6 (pull dynamique des campagnes / urgences depuis source diocèse — cette story pose le squelette statique, 8.6 le rend dynamique).
  - Story 7.1 (home : card « Soutenir / Faire un don » pointe ici).
  - Story 7.7 (page démarches : pas de doublon, mais lien croisé « Pour soutenir, voir /dons »).
- **Source de vérité** :
  - Catalogue statique des canaux : `lib/dons/catalog.ts` (TS const, analogue à la story 7.7).
  - URLs officielles : `donnons-gard-catholique.fr` (denier), URL diocèse Nîmes selon Settings.
  - Missions paroissiales : collection existante `Missions` (story 4.x).
  - Pas de système de paiement embarqué dans cette story (toujours redirection externe).
- **Hors-périmètre** :
  - Intégration Stripe / paiement in-app (pas dans MVP — l'app redirige toujours vers la plateforme officielle).
  - Reçu fiscal automatique (géré par la plateforme externe).
  - Don récurrent (idem géré externalisé).
  - Pull dynamique des campagnes (story 8.6).

## Acceptance Criteria

1. **AC-1 — Catalogue des canaux de don** :
   - Fichier : `lib/dons/catalog.ts`.
   - Type :
     ```ts
     export interface DonationChannel {
       slug: 'denier'|'quete-en-ligne'|'mission-paroissiale'|'urgence-caritative'|'soutien-pretre'|'legs-donation'
       titre: string
       sousTitre: string
       icone: 'heart'|'wallet'|'mission'|'sos'|'church'|'will'
       resume: string                       // 2-3 lignes
       montantSuggere?: string              // "8€ / mois" pour denier
       redirection: {
         label: string                       // texte du bouton
         url: string                         // externe (donnons-gard-catholique.fr/...)
         openInNewTab: boolean               // true pour externe
         rel?: string                        // "noopener noreferrer"
       }
       deductionFiscale: { eligible: boolean; pourcentage: number; texte: string }
       transparence: string                  // "100% reversé à la paroisse de votre choix"
       contact?: string                       // email/tel pour questions
       paroisseSpecifique?: boolean          // si dépend de la paroisse sélectionnée
     }
     ```
   - **6 canaux** :
     1. **Denier de l'Église** — soutien régulier au diocèse (déductible 66 %).
     2. **Quête en ligne** — équivalent dématérialisé de la quête dominicale (offrande libre, non déductible).
     3. **Mission paroissiale** — soutien d'une mission spécifique (catéchèse, jeunes, restauration église) — pointe vers `Missions` collection.
     4. **Urgence caritative** — soutien à une famille en difficulté via la paroisse (déductible si fonds dédié).
     5. **Soutien aux prêtres** — fonds spécifique (offrande de messe ou casuel) — informatif uniquement, contact direct prêtre.
     6. **Legs et donations** — informer sur les démarches notariales (lien diocèse).
   - **Validation Zod stricte** (`lib/dons/schema.ts`) + test que toutes les URLs externes sont HTTPS + domaine ∈ whitelist (`donnons-gard-catholique.fr`, `nimes-catholique.fr`, `eglise.catholique.fr`).
   - **Versioning** : champ global `CATALOG_VERSION = '1.0'`.

2. **AC-2 — Route `/dons`** :
   - Fichier : `app/(frontend)/dons/page.tsx`.
   - Rendering : SSR static (`revalidate: 86400`).
   - `generateMetadata` (helper story 7.5) :
     - Title : « Soutenir nos paroisses — Denier, quête, missions — Nîmes Sud-Ouest » (≤ 60).
     - Description : « Faire un don au denier, soutenir une mission paroissiale ou une famille en difficulté : 6 façons de soutenir l'Église catholique du Nîmes Sud-Ouest. Don déductible des impôts. » (≤ 160).
     - OG image : branding default (sauf si Branding dispose d'une image dédiée `dons`).
   - Schema.org : `BreadcrumbList` + `WebPage` + `Organization` (référence diocèse) + `DonateAction` (action `target` = `donnons-gard-catholique.fr`).

3. **AC-3 — Structure de la page** :
   1. **Hero** :
      - H1 : « Soutenir notre Église ».
      - Sous-titre : « Le don est une offrande libre, jamais une obligation. Voici les chemins possibles pour soutenir nos paroisses, nos missions et nos plus fragiles. ».
      - Note discrète : « 66 % de votre don au denier est déductible de vos impôts ».
   2. **Bandeau de transparence** (immédiatement visible) :
      - 3 chiffres clés : « 100 % de votre don au denier soutient les prêtres et la mission diocésaine » / « Aucun frais bancaire prélevé sur les dons en ligne via le diocèse » / « Reçu fiscal délivré automatiquement ».
      - Lien vers `/transparence` (page séparée — futur, ou ancrée sur `/mentions-legales` pour MVP — accepter fallback).
   3. **Grille des canaux** :
      - 6 `<DonationChannelCard>` en grid 1/2/3 colonnes selon viewport.
   4. **Section « Missions paroissiales actives »** :
      - Fetch SSR de `Missions` (collection story 4.x), filtre statut `publiee`, tri par `createdAt desc`, limit 6.
      - Pour chaque mission : carte avec image, titre, paroisse, montant collecté / objectif (si renseigné), bouton « Soutenir cette mission » → pointe vers la fiche mission ou un canal de don.
      - **Si aucune mission active** : section omise + petit texte « Aucune campagne en cours. Découvrez les autres façons de soutenir. ».
   5. **Section « Questions fréquentes »** :
      - `<FaqAccordion>` (composant existant story 7.7).
      - 6 questions :
        1. « Mon don est-il vraiment déductible ? »
        2. « Quelle est la différence entre denier et quête ? »
        3. « Puis-je donner à une paroisse précise ? »
        4. « Mon don est-il sécurisé ? »
        5. « Vais-je être sollicité par mail après mon don ? »
        6. « Puis-je faire un legs à mon décès ? »
   6. **Bloc contact** :
      - « Tu as une question fiscale ou tu veux faire un don spécifique ? Écris-nous : `[email diocèse]` ou appelle le `[tel diocèse]`. »
   7. **Footer** : `<SiteFooter>` (story 7.1).

4. **AC-4 — `<DonationChannelCard>`** :
   - Composant `components/dons/donation-channel-card.tsx`.
   - Layout : icône SVG inline 32 px + titre + sousTitre + résumé + (montantSuggere si présent) + badge déduction fiscale (vert si éligible, gris si non) + bouton CTA `<a href target rel>`.
   - Bouton CTA :
     - Texte : `canal.redirection.label` (ex. « Donner au denier maintenant »).
     - `target="_blank"` + `rel="noopener noreferrer"`.
     - Icône externe (↗) à droite du label.
     - Aria-label : « Donner au denier — s'ouvre dans un nouvel onglet sur donnons-gard-catholique.fr ».
   - Hover : `translateY(-2px)`, désactivé sous `prefers-reduced-motion`.
   - Card cliquable entièrement (event handler sur container redirige), mais bouton CTA reste focusable séparément (a11y).
   - Variant « urgence » : ruban rouge subtil pour `urgence-caritative`.

5. **AC-5 — Sécurité des liens externes** :
   - Validation **runtime** des URLs au build : test unitaire qui parse chaque URL et vérifie :
     - Protocole HTTPS.
     - Domaine ∈ whitelist.
     - Pas de query param suspicieux.
   - Tous les liens externes ont `rel="noopener noreferrer"` (anti-tabnabbing).
   - **Aucun tracker analytics tiers** sur ces liens (pas de wrapper, pas d'UTM Google Ads). UTM Plausible interne OK (cf. AC-9).

6. **AC-6 — Section Missions intégrée** :
   - Composant `components/dons/missions-grid.tsx`.
   - Si `Missions` collection n'a pas les champs nécessaires (objectif, image) → utiliser le minimum disponible (titre, paroisse, lien).
   - Bouton « Voir toutes les missions » → `/communaute/benevolat` (Epic 4) ou `/missions` selon implémentation existante.
   - Pour chaque mission : `aria-label` complet.

7. **AC-7 — A11y AAA** :
   - `<h1>` unique « Soutenir notre Église ».
   - Landmarks `<main>`, `<section>`.
   - FAQ accordion clavier (Up/Down/Home/End — déjà story 7.7).
   - Cards Donation et Missions : focus visible, ordre Tab logique.
   - Contraste 7:1 partout.
   - Texte alternatif sur toutes les icônes (`aria-label` ou texte visible).
   - Test axe AAA : 0 violation.
   - Test lecteur d'écran : annonce du caractère externe des liens (« nouvel onglet »).
   - Si aucune image décorative : tester sans Javascript (le contenu doit rester accessible).

8. **AC-8 — Performance** :
   - LCP mobile ≤ **1.5 s** (page statique, peu d'images).
   - CLS ≤ **0.02**.
   - Bundle delta ≤ **6 kB gzip**.
   - Aucun JS bloquant (FAQ accordion est client mais lazy).
   - Images missions : `next/image`, lazy loading, formats WebP/AVIF.

9. **AC-9 — Analytics éthiques** :
   - Plausible custom events :
     - `Dons Page Viewed`
     - `Dons Channel Clicked` `{ channel }` (sur clic CTA externe).
     - `Dons Mission Clicked` `{ missionId }`
     - `Dons FAQ Opened` `{ question }`
   - **Pas de tracking** d'identifiants utilisateur (aligne avec Plausible cookieless).
   - **Pas de redirection passée par un intermédiaire interne** type `/dons/redirect?to=...` (inutile complexité ; le clic externe est trackable directement via Plausible outbound).
   - Documenter dans `docs/architecture/donations.md` la politique « zéro dark pattern ».

10. **AC-10 — RGPD & éthique** :
    - **Aucun formulaire** sur la page (pas de mail collecté, pas de consentement à demander).
    - **Aucun cookie** ajouté.
    - **Aucune fingerprint tracking**.
    - Texte FAQ explicite : « Nous ne récupérons jamais votre identité ou votre email lors d'un don sur la plateforme externe. La plateforme du diocèse gère les reçus fiscaux selon sa propre politique de confidentialité (lien). ».
    - Lien explicite vers la politique de confidentialité diocèse (sur `donnons-gard-catholique.fr/confidentialite`).

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/dons/catalog.test.ts` :
        - Zod valide.
        - 6 canaux.
        - Toutes URLs HTTPS + whitelist domaines.
        - Tous canaux avec `redirection.rel = 'noopener noreferrer'` si `openInNewTab`.
      - `components/dons/donation-channel-card.test.tsx` :
        - Rendu de chaque variant.
        - Aria-label correct.
        - Bouton externe ouvre nouvel onglet.
    - **Integration** :
      - `tests/integration/dons-page.test.ts` :
        - GET `/dons` → 6 cards.
        - Section missions présente si missions actives.
        - Section missions omise si vide.
        - Schema.org DonateAction présent.
    - **E2E Playwright** :
      - Visiter `/dons` → 6 cards.
      - Clic « Donner au denier » → ouverture nouvel onglet, URL correcte.
      - FAQ accordion clavier.
      - axe AAA.
      - Lighthouse mobile ≥ 95 perf.

12. **AC-12 — Documentation** :
    - `docs/architecture/donations.md` :
      - Architecture catalog TS.
      - Politique éthique (zéro dark pattern, zéro tracking individuel).
      - Procédure pour ajouter un canal.
      - Procédure pour valider une nouvelle URL externe.
    - ADR-043 : « Page Dons — TS catalog + redirection externe (pas de paiement in-app) ».

## Tasks / Subtasks

- [x] **Task 1 — Catalogue** (AC #1, #5)
  - [x] 1.1 `lib/dons/catalog.ts` (6 entrées).
  - [x] 1.2 `lib/dons/schema.ts` (Zod + whitelist URL).
  - [x] 1.3 Tests catalogue.
- [x] **Task 2 — Composants** (AC #4, #6)
  - [x] 2.1 `components/dons/donation-channel-card.tsx`.
  - [x] 2.2 `components/dons/donation-icon.tsx` (6 SVG inline).
  - [x] 2.3 `components/dons/transparence-banner.tsx`.
  - [x] 2.4 `components/dons/missions-grid.tsx`.
- [x] **Task 3 — Page** (AC #2, #3, #7)
  - [x] 3.1 `app/(frontend)/dons/page.tsx`.
  - [x] 3.2 `generateMetadata` + Schema (Breadcrumb + DonateAction + FAQPage).
  - [x] 3.3 Fetch missions actives SSR.
  - [x] 3.4 FAQ 6 questions rédigées (ton sobre, fiable, sans pression).
- [x] **Task 4 — Analytics** (AC #9)
  - [x] 4.1 Câblage Plausible events.
- [x] **Task 5 — Tests** (AC #11)
  - [x] 5.1 Unit catalogue + schema.
  - [x] 5.2 Component tests.
  - [x] 5.3 Integration page.
  - [x] 5.4 E2E + axe AAA.
- [x] **Task 6 — Documentation** (AC #12)
  - [x] 6.1 `docs/architecture/donations.md`.
  - [x] 6.2 ADR-043.

## Dev Notes

### Pourquoi pas de paiement in-app ?

- L'Église a déjà sa plateforme officielle (`donnons-gard-catholique.fr`).
- Stripe + reçu fiscal + comptabilité = projet entier.
- Sortie cadrée : redirection officielle, traçabilité côté plateforme externe.
- ADR-043 documente cette décision.

### Ton et éthique

- **Jamais** « Donnez maintenant ! » en bouton agressif. Préférer « Faire un don au denier ».
- **Jamais** countdown « il reste X heures pour donner » (manipulation).
- Toujours afficher l'option « non éligible déduction fiscale » de façon transparente.
- FAQ : reconnaître que certaines personnes ne peuvent pas donner — pas de stigma.

### Whitelist URL : pourquoi ?

- Anti-injection : si quelqu'un PR un catalogue avec URL malveillante, le test bloque le merge.
- Whitelist domaine actuelle : `donnons-gard-catholique.fr`, `nimes-catholique.fr`, `eglise.catholique.fr`. Extensible via PR.

### Pièges à éviter

- ❌ Ne **PAS** rendre la page « émotionnellement intrusive » (photos d'enfants en détresse pour pousser au don).
- ❌ Ne **PAS** ajouter de modal popup « Vous partez sans donner ? ».
- ❌ Ne **PAS** mettre cookies tiers.
- ❌ Ne **PAS** intégrer iframe paiement (CSP + risque sécu).
- ⚠️ Toujours `rel="noopener noreferrer"` sur liens externes.
- ⚠️ Si Plausible outbound link tracking actif : OK, c'est cookieless.

### Project Structure Notes

```
lib/dons/
  catalog.ts                                          (nouveau, 6 canaux)
  schema.ts                                           (Zod + URL whitelist)
components/dons/
  donation-channel-card.tsx
  donation-icon.tsx
  transparence-banner.tsx
  missions-grid.tsx
app/(frontend)/dons/page.tsx                          (nouveau)
docs/architecture/donations.md
docs/decisions/ADR-043-dons-catalog-redirect-externe.md
tests/unit/lib/dons/catalog.test.ts
tests/unit/components/dons/*.test.tsx
tests/integration/dons-page.test.ts
tests/e2e/dons.spec.ts
```

### References

- [Source: globals/Settings.ts] — `dioceseDonationsUrl`.
- [Source: collections/Missions.ts] — fetch missions actives.
- [Source: Story 7.5] — Schema.org helpers.
- [Source: Story 7.7] — pattern FAQ + catalog TS.

### Library/Framework Requirements

- Aucune nouvelle dépendance.
- Réutiliser `<FaqAccordion>` story 7.7.

### Testing Requirements

- Vitest unit + integration.
- Playwright + axe AAA.
- Coverage ≥ **88 %** sur `lib/dons/*`, `components/dons/*`.

## Security Requirements

- Whitelist URL externe (anti-injection).
- `rel="noopener noreferrer"` partout.
- Pas de tracker tiers.
- Pas de formulaire (pas de XSS, pas de CSRF).
- CSP : `frame-src 'none'` (pas d'iframe).

## Performance Budget

- LCP ≤ 1.5 s.
- CLS ≤ 0.02.
- Bundle delta ≤ 6 kB.

## Observability Requirements

- Plausible custom events (cf. AC-9).
- Pino : `dons.page_view` (debug).
- Pas d'audit log spécifique (page passive).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] Whitelist URL test vert
- [ ] axe AAA 0 violation

**A11y**
- [ ] Tous les liens externes : annonce « nouvel onglet »
- [ ] Contraste 7:1
- [ ] Clavier complet

**Performance**
- [ ] LCP ≤ 1.5 s
- [ ] CLS ≤ 0.02
- [ ] Bundle ≤ 6 kB

**Éthique / Contenu**
- [ ] Zéro dark pattern (revue manuelle)
- [ ] Ton sobre, pas de pression
- [ ] Transparence claire 66 % déductibilité

**SEO**
- [ ] DonateAction JSON-LD valide (Rich Results Test)
- [ ] FAQPage valide

**Documentation**
- [ ] `docs/architecture/donations.md` complet
- [ ] ADR-043

**PR**
- [ ] Captures mobile + desktop + light + dark
- [ ] Capture sans mission active (empty state)
- [ ] Capture avec 6 missions actives

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
- Catalogue 6 canaux avec Zod validation et URL whitelist.
- Composants UI : carte donation (hover, badge fiscal, ruban urgence), icônes SVG, bannière transparence, grille missions.
- Page `/dons` SSR statique (revalidate 86400) avec generateMetadata, Schema.org (BreadcrumbList + Organization + DonateAction + FAQPage).
- Fetch missions actives depuis Payload avec depth:1.
- FAQ 6 questions avec tracked accordion.
- Analytics Plausible : page view, channel click, mission click, FAQ open.
- Tests unitaires : 11 tests catalogue + 6 tests composant = 17 verts.
- Tests intégration : 5 tests verts.
- Tests E2E : 4 tests (cards, CTA nouvel onglet, clavier FAQ, axe).
- Documentation : `donations.md` + ADR-043.
- Lint 0 erreur sur les fichiers story. Typecheck OK.

### File List
- `lib/dons/schema.ts` (nouveau)
- `lib/dons/catalog.ts` (nouveau)
- `components/dons/donation-icon.tsx` (nouveau)
- `components/dons/donation-channel-card.tsx` (nouveau)
- `components/dons/transparence-banner.tsx` (nouveau)
- `components/dons/missions-grid.tsx` (nouveau)
- `components/dons/dons-plausible-tracker.tsx` (nouveau)
- `components/dons/tracked-faq-accordion.tsx` (nouveau)
- `app/(frontend)/dons/page.tsx` (nouveau)
- `tests/unit/lib/dons/catalog.test.ts` (nouveau)
- `tests/unit/components/dons/donation-channel-card.test.tsx` (nouveau)
- `tests/integration/dons-page.test.ts` (nouveau)
- `tests/e2e/dons.spec.ts` (nouveau)
- `docs/architecture/donations.md` (nouveau)
- `docs/decisions/ADR-043-dons-catalog-redirect-externe.md` (nouveau)

### Review Findings
_À remplir._

## Change Log
- 2026-05-12 : Story créée pour Epic 8.
- 2026-05-12 : Implémentation complète — catalogue, composants, page, tests, documentation.
