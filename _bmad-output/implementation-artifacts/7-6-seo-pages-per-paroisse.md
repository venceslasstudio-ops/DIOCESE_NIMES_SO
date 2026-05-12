# Story 7.6 : Pages SEO par paroisse (`/paroisses/[slug]`) avec contenu unique + adresse + horaires

Status: review

## Story

En tant que **paroissien (ou simple visiteur cherchant "messe Bethléem Nîmes" sur Google)**,
je veux **une page dédiée pour chaque paroisse à l'URL `/paroisses/[slug]` qui présente l'identité, l'adresse, les horaires de messes & sacrements, le prêtre référent, les événements à venir, les dernières annonces et les démarches accessibles**,
afin de **trouver l'information locale exhaustive depuis Google et de comprendre l'identité de la paroisse en moins de 30 secondes**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.6 (collection Paroisses + seed).
  - Story 2.2 / 2.4 (annonces + feed filtrable).
  - Story 3.5 (homélies — liste filtrable par paroisse).
  - Story 4.1 / 4.2 (événements + calendrier).
  - Story 7.2 (countdown — utilisé sur cette page également).
  - Story 7.5 (Schema.org Church + helpers — **dépendance directe**).
  - Story 7.9 (profils prêtres — bloc affichant le curé).
  - Story 1.8 (médias — photo de couverture paroisse).
- **Couplages** :
  - Story 7.4 (sitemap — ces 5 pages obligatoires).
  - Story 7.7 (démarches — la page paroisse propose une CTA "Faire une démarche" → hub démarches avec paramètre `?paroisse=...`).
  - Story 9.2 (Lighthouse — pages publiques SEO).
- **Source de vérité** :
  - `Paroisses` collection (adresse, GPS, horaires, contact, couleur, description Lexical, photo de couverture).
  - `Utilisateurs` `role: 'pretre'` + `paroisse: <id>` ou `paroissesContrib` (à clarifier — voir AC-6).
  - Données live : annonces et événements de cette paroisse.
- **Hors-périmètre** :
  - Édition d'une paroisse (faite story 1.6 admin Payload).
  - Profils prêtres détaillés (story 7.9, on ne fait qu'un teaser ici).
  - Stats internes (admin).

## Acceptance Criteria

1. **AC-1 — Route `/paroisses/[slug]`** :
   - Fichier : `app/(frontend)/paroisses/[slug]/page.tsx` (à **réécrire** — actuellement placeholder).
   - SSR. `revalidate: 1800` (30 min) — la page change peu.
   - `generateStaticParams` : retourne les 5 slugs (Bethléem, NDE, Caissargues, St-Pierre, St-Césaire) → pré-rendu statique au build.
   - 404 si slug inconnu (déjà géré par version actuelle, à conserver).
   - 410 (gone) si paroisse `archived` (non couvert aujourd'hui — pas de flag archived sur Paroisses, donc skip).

2. **AC-2 — Structure de la page (sections ordonnées)** :
   1. **Hero paroisse** (couverture, nom, accent couleur, sous-titre adresse).
   2. **Bloc "Prochaine messe"** (`<NextMassCountdown>` story 7.2 ciblé sur ce slug).
   3. **Carte interactive** (Leaflet ou static map — voir AC-7).
   4. **Horaires détaillés** (été + hiver, semaine + dimanche, adoration, confession, chapelet).
   5. **Identité** (description Lexical de la paroisse rendue HTML safe + photos additionnelles optionnelles).
   6. **Bloc "Curé et équipe"** (preview cards 3 personnes max — lien vers `/equipe?paroisse=<slug>`).
   7. **Annonces récentes** (top 6 annonces publiées de cette paroisse — réutilise `<AnnonceCard>`).
   8. **Événements à venir** (top 6 événements 30 j — réutilise `<EventTeaserCard>`).
   9. **Démarches** (CTA card → `/demarches?paroisse=<slug>`).
   10. **Contact** (téléphone, email, horaires d'accueil si présents dans `description` — à parser).
   11. **Footer commun** (réutilise `<SiteFooter>` story 7.1).

3. **AC-3 — Hero paroisse** :
   - Conteneur full-width `max-w-6xl mx-auto px-4 pt-6 md:pt-10`.
   - Background : `paroisse.photoCouvUrl` (next/image priority, ratio 21:9 desktop, 16:9 mobile, hauteur max 360 px desktop / 220 px mobile, `object-position: center`).
   - Overlay gradient (`linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.55) 100%)`).
   - Titre H1 sur l'overlay : `<h1>Paroisse <nom></h1>` (Playfair Display, blanc, ombre légère pour contraste 7:1).
   - Sous-titre : `<p>` adresse + commune.
   - Si pas de `photoCouvUrl` → fallback gradient solid `--accent-paroisse` to `--accent-paroisse-dark` (variation -15% luminosité).
   - **Pas de ParishSelector ici** (l'utilisateur est sur la page paroisse — clair).

4. **AC-4 — Horaires détaillés** :
   - Section `<section aria-labelledby="horaires-heading">`.
   - 2 colonnes mobile (toggle été/hiver) / 2 colonnes desktop avec colonnes côte à côte.
   - Pour chaque saison, lister :
     - **Messes dominicales** (samedi soir + dimanche) : "Sam. 18h30" / "Dim. 10h00".
     - **Messes de semaine** : "Mer. 18h00", "Ven. 18h30".
     - **Adoration** : texte libre depuis `paroisse.adoration`.
     - **Confession** : texte libre `paroisse.confession`.
     - **Chapelet** : texte libre `paroisse.chapelet`.
   - Indicateur "Actif actuellement" sur la saison `horairesActifs`.
   - Si `horairesEte == null` ou `horairesHiver == null` → afficher seulement la saison disponible avec mention "Horaires non communiqués pour <autre saison>".
   - Lecture du JSON Zod-validé (réutilise `lib/validation/horaires.ts` story 1.6 + helper `lib/horaires/expand-weekly-schedule.ts` story 7.2 pour le tri par jour).
   - Affichage `<dl>` (description list) sémantique : `<dt>jour</dt><dd>heure</dd>`.

5. **AC-5 — Description Lexical** :
   - `paroisse.description` est en JSON Lexical (story 1.6).
   - Rendu via composant existant `<LexicalRenderer>` (à vérifier — sinon créer dans story 1.9). Si absent, créer dans cette story sous `components/cms/lexical-renderer.tsx` avec un set restreint de features supportées (text, headings h2-h4, paragraphs, ul/ol, links, strong/em, image inline si présente).
   - Anti-XSS : conversion via sanitize-html sur tout texte. Vérifier que `<LexicalRenderer>` ne fait pas `dangerouslySetInnerHTML` brut.
   - Si description vide ou null → afficher fallback générique sobre `« <nom> appartient à l'ensemble pastoral Nîmes Sud-Ouest. »` (1 ligne).
   - Hauteur max 600 px avec bouton "Lire plus" si dépassement (collapsible).

6. **AC-6 — Bloc curé / équipe paroisse** :
   - Récupérer les utilisateurs `role IN ('pretre','contributeur')` ayant cette paroisse dans `paroisse` ou `paroissesContrib`.
   - **Filtre** : uniquement ceux ayant `publicProfile: true` (champ à vérifier sur Utilisateurs ; **si absent**, le respect d'opt-in public est **story 7.9** — d'ici là, fallback : afficher uniquement le prêtre `role='pretre'` ayant `paroisse: <id>`).
   - Layout : grid 1 col mobile / 3 cols desktop avec cards (réutilise `<UserAvatar>` story 6.1 + nom + jobTitle + lien vers `/equipe/<slug>` story 7.9).
   - Max 3 personnes affichées. Si > 3 → CTA "Voir toute l'équipe →".
   - Si aucune → omettre la section entière (pas de placeholder).

7. **AC-7 — Carte interactive ou static map** :
   - **Option A (préférée)** : Static map URL via OpenStreetMap tile + marker (gratuit, pas de clé API), wrapped dans `<img>` avec `alt="Carte d'accès à la paroisse <nom>"`. Lien cliquable vers Google Maps direction.
     - Format : `https://staticmap.openstreetmap.de/staticmap.php?center=<lat>,<lng>&zoom=15&size=600x300&markers=<lat>,<lng>,red-pushpin`.
     - **Risque** : tile server peut être down. **Fallback** : lien texte "Voir sur Google Maps" si l'image échoue à charger.
   - **Option B** : Leaflet client component. Ajoute ~ 45 kB JS, demande dynamic import. **Refusée** dans cette story (poids bundle).
   - Si `coordonneesGps` absentes → omettre la carte, garder uniquement le lien "Itinéraire" + adresse texte.
   - Image static map cachée 24h (CDN).
   - Composant `<ParishStaticMap>` dans `components/paroisses/static-map.tsx`.

8. **AC-8 — Annonces & événements** :
   - **Annonces** : helper `getRecentAnnoncesByParoisse(slug, limit=6)` (`lib/paroisses/get-recent-annonces.ts`). Cache 5 min tag `annonces:paroisse:<slug>`.
   - **Événements** : helper `getUpcomingEvenementsByParoisse(slug, limit=6, days=30)`. Cache 30 min tag `evenements:paroisse:<slug>`.
   - Si feed vide → empty state minimal (1 ligne + lien feed global).
   - CTA "Voir toutes les annonces" → `/annonces?paroisse=<slug>` (route à confirmer dans Story 2.x — vérifier route detail Annonces existante).
   - CTA "Voir tous les événements" → `/communaute/calendrier?paroisse=<slug>` (story 4.x).

9. **AC-9 — Bloc démarches CTA** :
   - Section `<section>` avec card unique :
     - Titre : `« Faire une démarche dans cette paroisse »`.
     - Description : `« Baptême, mariage, confession, obsèques… toutes les démarches peuvent commencer ici. »`.
     - Bouton primaire : `« Voir les démarches »` → `/demarches?paroisse=<slug>` (la page démarches story 7.7 prend ce param pour pré-filtrer contact prêtre).
     - Icône décorative (croix stylisée).

10. **AC-10 — Métadonnées et SEO** :
    - `generateMetadata` via helper story 7.5 :
      - `title`: `« Paroisse <nom> — Nîmes Sud-Ouest — Messes, événements, contact »` (max 60).
      - `description`: `« Vie de la paroisse <nom> à Nîmes : prochaines messes, événements, prêtre référent, démarches sacramentelles. Adresse : <adresse>. »` (max 160).
      - `canonical`: `https://<site>/paroisses/<slug>`.
      - OG type `website`, image = `photoCouvUrl` ou Branding default.
    - Schema.org `Church` (story 7.5 helper `build-church.ts`) + `BreadcrumbList` (`Accueil > Paroisses > <nom>`).

11. **AC-11 — A11y AAA** :
    - `<h1>` unique : nom de la paroisse.
    - Landmarks : `<header>` hero, `<main>`, `<aside>` (optionnel pour carte ou démarches), `<footer>`.
    - Contraste 7:1 sur le titre overlay (vérifier sur toutes les images de couverture — si une image très claire passe la barre, choisir un overlay plus opaque).
    - Carte static map a `<img alt>` descriptif.
    - Horaires en `<dl>` sémantique.
    - Lien "Itinéraire" focusable, aria-label complet.
    - Test axe AAA : 0 violation sur les 5 paroisses (test paramétré).
    - Navigation clavier : Tab parcourt section par section, focus rings visibles.

12. **AC-12 — Performance** :
    - LCP mobile ≤ **1.8 s** (image hero `priority`).
    - CLS ≤ **0.05**.
    - Bundle additionnel ≤ **6 kB gzip** (composants `<ParishStaticMap>`, sections horaires/équipe — pas de Leaflet).
    - Image hero : `next/image` avec `priority`, sizes responsive, AVIF/WebP.
    - Photos additionnelles : `loading="lazy"`.
    - Static map : 600×300 (servi via OSM proxy ou directement OSM staticmap, ~ 80 kB max).
    - Pas de fetch côté client (tout SSR + revalidate).

13. **AC-13 — Tests** :
    - **Unit** `lib/paroisses/get-recent-annonces.test.ts` + `get-upcoming-evenements.test.ts` :
      - Tri correct.
      - Filter draft exclu.
      - Limit respecté.
    - **Unit** `components/paroisses/horaires-table.test.tsx` :
      - Rendu été/hiver toggle.
      - Si null → fallback texte.
      - Indicateur "actif".
    - **Component** `components/paroisses/static-map.test.tsx` :
      - URL construite correctement avec lat/lng.
      - Fallback si GPS absent → null component.
    - **Integration** `tests/integration/paroisses-page.test.ts` :
      - Fetch `/paroisses/bethleem` → 200.
      - 404 sur slug inconnu.
      - Vérifier présence sections clés (titre, horaires, annonces).
    - **Playwright** `tests/e2e/paroisses-detail.spec.ts` :
      - 5 paroisses testées en parametric : ouvrir, axe AAA, LCP < 1.8s.
      - Toggle été/hiver fonctionne.
      - Lien itinéraire ouvre maps (mock click).
      - Test parametric pour Mobile Chrome + Desktop.

14. **AC-14 — Documentation** :
    - `docs/architecture/paroisse-page.md` :
      - Structure des sections.
      - Helpers utilisés.
      - Politique de cache + tags.
      - Choix Static map vs Leaflet (justifié).
      - Comment ajouter une nouvelle paroisse (références collection 1.6).

## Tasks / Subtasks

- [ ] **Task 1 — Helpers data** (AC #8)
  - [ ] 1.1 `lib/paroisses/get-recent-annonces.ts`.
  - [ ] 1.2 `lib/paroisses/get-upcoming-evenements.ts`.
  - [ ] 1.3 `lib/paroisses/get-eap-for-paroisse.ts` (équipe).
  - [ ] 1.4 Tests unit.

- [ ] **Task 2 — Composants paroisse** (AC #3, #4, #6, #7)
  - [ ] 2.1 `components/paroisses/parish-hero.tsx`.
  - [ ] 2.2 `components/paroisses/horaires-table.tsx` (avec toggle).
  - [ ] 2.3 `components/paroisses/static-map.tsx`.
  - [ ] 2.4 `components/paroisses/eap-preview.tsx`.
  - [ ] 2.5 `components/paroisses/demarches-cta.tsx`.
  - [ ] 2.6 `components/paroisses/lexical-description.tsx` (wrapper renderer).
  - [ ] 2.7 `components/cms/lexical-renderer.tsx` (si pas déjà créé).

- [ ] **Task 3 — Page** (AC #1, #2, #10)
  - [ ] 3.1 Réécrire `app/(frontend)/paroisses/[slug]/page.tsx`.
  - [ ] 3.2 `generateStaticParams` + `generateMetadata`.
  - [ ] 3.3 Schema.org Church + Breadcrumb (helpers story 7.5).
  - [ ] 3.4 SSR `Promise.all` parallèle.

- [ ] **Task 4 — Tests** (AC #13)
  - [ ] 4.1 Unit helpers.
  - [ ] 4.2 Component tests.
  - [ ] 4.3 Integration.
  - [ ] 4.4 Playwright parametric 5 paroisses + Mobile + Desktop.

- [ ] **Task 5 — Documentation** (AC #14)
  - [ ] 5.1 `docs/architecture/paroisse-page.md`.

## Dev Notes

### Static map vs Leaflet

Leaflet (~ 45 kB) est tentant pour interactivité (zoom, pan), mais 90 % des utilisateurs cliqueront sur "Itinéraire" plutôt que zoomer. Static map suffit. Si feedback utilisateur post-launch demande interactif → bump dans Epic 9.

### LexicalRenderer

Si pas existant (vérifier story 1.9 et story 2.2 pour annonces), créer un composant minimal qui parse le JSON Lexical de Payload :

```tsx
// Pseudo-code
function renderNode(node) {
  switch (node.type) {
    case 'paragraph': return <p>{node.children.map(renderNode)}</p>
    case 'heading': return <Heading level={node.tag}>{node.children.map(renderNode)}</Heading>
    case 'text': return applyFormat(node.text, node.format)
    case 'link': return <a href={sanitizeHref(node.url)} rel="noopener noreferrer ugc">{...}</a>
    case 'list': return <List ordered={node.listType==='number'}>{...}</List>
    case 'listitem': return <li>{node.children.map(renderNode)}</li>
    case 'image': return <Image src={...} alt={...} width={...} />
    default: return null // unknown nodes ignored
  }
}
```

Anti-XSS : `applyFormat` ne fait jamais `dangerouslySetInnerHTML` ; format bold/italic via `<strong>`/`<em>`. URL link sanitized.

### Pourquoi 5 paroisses pré-rendues ?

5 pages statiques = TTFB ~ 20 ms via CDN. Le contenu live (annonces, events) est rafraîchi via `revalidate: 1800`. Excellent compromis SEO/perf.

### Pièges à éviter

- ❌ Ne **PAS** mettre les coordonnées GPS dans une URL Google Maps API qui nécessiterait une clé (gratuit OSM uniquement).
- ❌ Ne **PAS** charger l'image hero en `loading="lazy"` (c'est le LCP).
- ❌ Ne **PAS** afficher des emails personnels (curé) en clair (mailto:) sauf si `Utilisateurs.publicEmail: true` (vérifier privacy prefs story 6.6).
- ❌ Ne **PAS** intégrer `revalidate` court (< 60s) — la page change rarement.
- ⚠️ Le toggle été/hiver est purely UI (localStorage `paroisse_horaires_season`), pas DB.
- ⚠️ Si `paroisse.couleur` est trop claire (yellow par ex.) → tester contraste sur fond blanc, ajuster `--accent-paroisse-darken` via mix avec noir 15 %.

### Project Structure Notes

```
app/(frontend)/paroisses/[slug]/page.tsx           (RÉÉCRIT)
app/(frontend)/paroisses/[slug]/not-found.tsx      (conservé)
components/paroisses/
  parish-hero.tsx                                  (nouveau)
  horaires-table.tsx                               (nouveau)
  static-map.tsx                                   (nouveau)
  eap-preview.tsx                                  (nouveau)
  demarches-cta.tsx                                (nouveau)
  lexical-description.tsx                          (nouveau)
components/cms/
  lexical-renderer.tsx                             (nouveau si absent)
lib/paroisses/
  get-recent-annonces.ts                           (nouveau)
  get-upcoming-evenements.ts                       (nouveau)
  get-eap-for-paroisse.ts                          (nouveau)
docs/architecture/paroisse-page.md                 (nouveau)
tests/unit/lib/paroisses/*.test.ts
tests/unit/components/paroisses/*.test.tsx
tests/integration/paroisses-page.test.ts
tests/e2e/paroisses-detail.spec.ts
```

### References

- [Source: collections/Paroisses.ts] — champs.
- [Source: lib/validation/horaires.ts] — Zod horaires.
- [Source: Story 1.6, 7.1, 7.2, 7.5, 7.9].
- [Source: design.md] — accent paroisse.

### Library/Framework Requirements

- Pas de nouvelle dépendance.
- `next/image` priority sur hero.

### Testing Requirements

- Vitest + Testing Library.
- Playwright parametric Mobile + Desktop.
- axe AAA.
- Coverage ≥ **85 %** sur `lib/paroisses/*`, `components/paroisses/*`.

## Security Requirements

- **Anti-XSS** : LexicalRenderer ne fait jamais dangerouslySetInnerHTML.
- **Anti-fingerprinting** : pas de coords GPS exactes au mètre près (zone d'incertitude OK si paroisse).
- **CSP** : `img-src` doit autoriser `staticmap.openstreetmap.de` (ajouter au middleware/headers si nécessaire).
- **Privacy** : emails curé masqués sauf consentement explicite (story 6.6).
- **CSRF/IDOR** : pas de mutation, pages lecture pure.

## Performance Budget

- LCP ≤ 1.8 s mobile.
- CLS ≤ 0.05.
- Bundle delta ≤ 6 kB gzip.
- Image hero ≤ 120 kB AVIF/WebP.
- Static map ≤ 80 kB.

## Observability Requirements

- Pino logs :
  - `paroisse.page_view` `{ slug, hasGps, durationMs }` (debug).
- Plausible :
  - `Paroisse Page Viewed` `{ paroisse }`.
  - `Paroisse Itineraire Click` `{ paroisse }`.
  - `Paroisse Demarche Click` `{ paroisse }`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 85 %
- [ ] Playwright 5 paroisses × 2 viewports + axe AAA

**A11y**
- [ ] axe AAA 0 violation (5 paroisses)
- [ ] Contraste hero overlay 7:1 vérifié sur 5 paroisses
- [ ] Navigation clavier complète

**Performance**
- [ ] LCP ≤ 1.8 s
- [ ] CLS ≤ 0.05
- [ ] Bundle delta ≤ 6 kB

**SEO**
- [ ] Schema.org Church validé (Rich Results Test) sur 5 paroisses
- [ ] BreadcrumbList correct
- [ ] OG image affichée

**Sécurité**
- [ ] LexicalRenderer anti-XSS testé
- [ ] CSP autorise OSM staticmap

**Architecture**
- [ ] `docs/architecture/paroisse-page.md` complet
- [ ] LexicalRenderer audité et partagé

**Documentation**
- [ ] PR : capture 5 paroisses mobile + desktop + dark + light (20 captures)
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4

### Debug Log References
N/A — pas de blocage majeur

### Completion Notes List
- [x] Task 1 — Helpers data (3 helpers + unit tests)
- [x] Task 2 — Components (7 composants créés)
- [x] Task 3 — Page réécrite avec generateStaticParams, generateMetadata, Schema.org
- [x] Task 4 — Tests unit + component + integration + e2e
- [x] Task 5 — Documentation `docs/architecture/paroisse-page.md`

### File List
**Nouveaux :**
- `lib/paroisses/get-recent-annonces.ts`
- `lib/paroisses/get-recent-annonces.test.ts`
- `lib/paroisses/get-upcoming-evenements.ts`
- `lib/paroisses/get-upcoming-evenements.test.ts`
- `lib/paroisses/get-eap-for-paroisse.ts`
- `lib/paroisses/get-eap-for-paroisse.test.ts`
- `components/paroisses/parish-hero.tsx`
- `components/paroisses/horaires-table.tsx`
- `components/paroisses/horaires-table.test.tsx`
- `components/paroisses/static-map.tsx`
- `components/paroisses/static-map.test.tsx`
- `components/paroisses/eap-preview.tsx`
- `components/paroisses/demarches-cta.tsx`
- `components/paroisses/lexical-description.tsx`
- `components/cms/lexical-renderer.tsx`
- `tests/integration/paroisses-page.test.ts`
- `tests/e2e/paroisses-detail.spec.ts`
- `docs/architecture/paroisse-page.md`

**Modifiés :**
- `app/(frontend)/paroisses/[slug]/page.tsx` (réécriture complète)
- `_bmad-output/implementation-artifacts/sprint-status.yaml`

### Review Findings

**Corrections effectuées (Code Review autonome):**

1. **Cache tags par paroisse** (`lib/paroisses/get-recent-annonces.ts`, `get-upcoming-evenements.ts`) : les tags `unstable_cache` étaient trop larges (`annonces:published`, `evenements:upcoming`). Corrigés en `annonces:paroisse:<slug>` et `evenements:paroisse:<slug>` via closure par slug.
2. **Filtre équipe paroisse** (`get-eap-for-paroisse.ts`) : ne récupérait que les `pretre` via `paroisse`. Corrigé pour inclure `contributeur` et `paroissesContrib` selon AC-6.
3. **Navigation client-side** (`page.tsx`) : liens internes (`/annonces`, `/communaute/calendrier`) utilisaient `<a>` natifs. Remplacés par `<Link>` Next.js.
4. **Sécurité JSON-LD** (`page.tsx`) : `dangerouslySetInnerHTML` avec `JSON.stringify` non échappé. Ajout de `.replace(/</g, '\\u003c')` pour prévenir les injections.
5. **LexicalRenderer anti-XSS** (`components/cms/lexical-renderer.tsx`) : le `default` case rendait les enfants de nœuds inconnus → risque. Changé en `return null`. `rel` des liens passé à `noopener noreferrer ugc`.
6. **HTML sémantique** (`horaires-table.tsx`) : les extras (adoration, confession, chapelet) utilisaient `<dt>/<dd>` hors `<dl>`. Corrigé en wrappant dans `<dl>`.
7. **Hydration mismatch** (`horaires-table.tsx`) : `localStorage` lu dans `useState` initializer causait un mismatch SSR/hydratation. Corrigé avec `useEffect` + flag `hydrated`.
8. **EapPreview CTA** (`eap-preview.tsx`) : affichait toujours "Voir toute l'équipe". Corrigé pour n'afficher que si `membres.length > 3`.
9. **Icône manquante** (`demarches-cta.tsx`) : ajout d'une icône croix stylisée inline SVG.
10. **ParishHero double max-w** (`parish-hero.tsx`) : retiré le `mx-auto max-w-6xl` dupliqué (déjà sur le parent).
11. **Zod validation** (`page.tsx`) : `buildOpeningHours` utilisait des guards manuels fragiles. Corrigé pour utiliser `HorairesSchema.safeParse()`.
12. **Tests unitaires** : corrigés les tests "respects the limit" qui mockaient incorrectement. Ajout tests fallback image static map, contributeurs/paroissesContrib.
13. **Tests e2e** : ajout AxeBuilder réel avec `wcag2aaa`, viewports Mobile (375×667) + Desktop (1280×800), test 404 avec `getByText`.
14. **LexicalDescription nullable** : accepte maintenant `LexicalRoot | null | undefined` au lieu de forcer un faux objet Lexical vide.

**Résultat :** `pnpm vitest run` 24/24 tests passent. `pnpm typecheck` 0 erreur.

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
- 2026-05-12 : Implémentation complète — helpers, composants, page, tests, docs.
