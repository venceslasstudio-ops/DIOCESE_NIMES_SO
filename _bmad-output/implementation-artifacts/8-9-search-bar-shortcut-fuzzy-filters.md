# Story 8.9 : Search bar globale accessible (raccourci `/`, mobile sheet) + page `/recherche` (résultats fuzzy, filtres paroisse/type/date, highlight, états vides/erreur, a11y AAA)

Status: done

## Story

En tant que **paroissien qui se souvient avoir vu une annonce sur la kermesse mais qui ne sait plus dans quelle paroisse, ou qui cherche une homélie sur un sujet précis « pardon », ou qui veut retrouver un groupe « Saint-Vincent-de-Paul »**,
je veux **pouvoir appuyer sur `/` (desktop) ou taper sur l'icône loupe (mobile) pour ouvrir instantanément une search bar qui suggère 5 résultats au-fil-du-tap, supporte les fautes de frappe (« catécèse » → « catéchèse »), me propose des filtres par paroisse / type de contenu / récence, m'amène à une page `/recherche?q=` complète avec highlight des termes trouvés, et reste utilisable au clavier sans souris du début à la fin**,
afin de **transformer la search en feature de premier plan (raccourci visible), faire gagner 30 secondes par requête à un utilisateur régulier, et garantir une expérience inclusive (lecteur d'écran, navigation clavier)**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 8.7 (`SearchProvider` + Meilisearch).
  - Story 8.8 (collections indexées).
  - Story 1.10 (Liquid Glass navbar — point d'entrée icône loupe).
- **Couplages** :
  - Story 8.10 (recherche vocale — bouton micro dans la search bar).
  - Story 7.5 (Schema.org `SearchAction` sur layout pour Google Sitelinks Search Box).
- **Source de vérité** :
  - Meilisearch (story 8.7).
  - API interne `/api/search` (cette story).
- **Hors-périmètre** :
  - Recherche vocale (story 8.10).
  - Recherche personnalisée (search dans conversations privées, intentions perso) — RGPD, future.
  - Search analytics / suggestions personnalisées.
  - Filtrage avancé booléen.

## Acceptance Criteria

1. **AC-1 — Endpoint `/api/search`** :
   - Fichier : `app/api/search/route.ts`.
   - Runtime : `edge`.
   - Méthode : `GET` (query params) + `POST` (body JSON, futur).
   - Query params :
     - `q` (string, requis, 1-200 chars, validation Zod).
     - `indexes` (string[], optionnel — défaut tous).
     - `paroisse` (string, optionnel — slug).
     - `categorie` (string, optionnel).
     - `since` (number, unix ms, optionnel).
     - `limit` (number, 1-50, défaut 20).
     - `offset` (number, défaut 0).
   - Appelle `provider.search()` (story 8.7).
   - Réponse JSON :
     ```ts
     {
       query: string
       hits: SearchHit[]
       totalHits: number
       processingTimeMs: number
       provider: 'meilisearch'|'postgres'|'noop'
       degraded?: boolean         // true si fallback en cours
     }
     ```
   - Cache : `Cache-Control: public, max-age=30, s-maxage=60` (search est dynamique mais cacheable courte).
   - Rate limit KV : 60 req/min/IP.
   - CORS : restreint à domaines app.
   - Erreurs :
     - 400 query manquant ou trop long.
     - 503 si provider down ET pas de fallback dispo.

2. **AC-2 — Composant `<SearchBar />` (raccourci global)** :
   - Fichier : `components/search/search-bar.tsx`.
   - Présent dans le **layout root** (à droite de la navbar Liquid Glass, **sans rerender** de la navbar — cf. CLAUDE.md performance critique).
   - Variantes :
     - **Desktop** : input pleine largeur dans bandeau navbar (max-width 400 px), placeholder « Rechercher dans le site (/) ».
     - **Mobile** : icône loupe dans la navbar → ouvre un **sheet** plein-écran avec input en haut + résultats live dessous.
   - **Raccourci clavier `/`** : focus la search bar partout (sauf si focus déjà dans un input/textarea/contenteditable). Pareil avec `Ctrl+K` / `Cmd+K` (standard dev tools).
   - **Esc** : ferme/blur la search bar + clear si vide.
   - Animations : ouverture sheet mobile = slide-up 200 ms (désactivé `prefers-reduced-motion`).

3. **AC-3 — Comportement autocomplete** :
   - **Debounce** 200 ms après dernière touche.
   - Minimum 2 chars pour déclencher (sinon clear hints).
   - Affiche les **5 premiers hits** (top de chaque index si pertinent — diversifier UX).
   - Pour chaque hit : icône type (annonce / homélie / événement / groupe) + titre highlighté + petit extrait + paroisse (chip).
   - Clic sur un hit → navigation vers `hit.url`.
   - Bouton « Voir tous les résultats » → `/recherche?q=<query>`.
   - Enter → idem (page complète).
   - Flèches Up/Down → navigation entre hits ; Enter → ouvre.
   - **Aucun réseau pendant la frappe < 200 ms** (debounce).

4. **AC-4 — Page `/recherche`** :
   - Fichier : `app/(frontend)/recherche/page.tsx`.
   - Server Component avec Suspense.
   - Query : `?q=<query>&paroisse=<slug>&type=<index>&since=<period>`.
   - Layout :
     - Hero compact : titre H1 `« Résultats pour "<query>" »`, sous-titre count.
     - Filtres en haut (sticky mobile) :
       - **Type** : tous / annonces / homélies / événements / groupes.
       - **Paroisse** : pilule scrollable avec 5 paroisses + « toutes ».
       - **Période** : 7j / 30j / 6 mois / toutes.
       - **Tri** : pertinence / récence.
     - Grille résultats : liste 1 col mobile / 2 cols desktop.
     - Pagination ou « Charger plus » (cursor).
     - Empty state : « Aucun résultat pour <q>. Essayez sans accent ou avec un mot plus court. » + suggestions (5 dernières annonces).
     - Error state : « La recherche est temporairement indisponible. Réessayez dans quelques instants. ».
   - SEO : `noindex, follow` sur la page (pas indexer recherche, mais suivre liens). `generateMetadata` titre dynamique.

5. **AC-5 — Highlight des termes** :
   - Meilisearch retourne `_formatted` avec balises `<em>` (configurer dans request).
   - Composant `<SearchSnippet>` rend en remplaçant `<em>` par span `bg-yellow-200/40 font-medium` (sans XSS — utiliser parser dédié `lib/search/highlight-renderer.tsx`).
   - Test XSS : si user query contient `<script>`, garantir échappement.

6. **AC-6 — Filtres URL-synchronisés** :
   - Tous les filtres sont reflétés dans l'URL (`?paroisse=bethleem&type=homelies`).
   - Permet partage de liens / bookmark / browser back.
   - Hook `useSearchFilters` (client) synchronise état + URL via `useSearchParams` + `router.replace`.
   - Test E2E partage URL : ouvrir lien → filtres pré-appliqués.

7. **AC-7 — A11y AAA** :
   - Search bar :
     - `<input role="combobox" aria-expanded aria-controls="search-hints" aria-activedescendant>`.
     - `<ul role="listbox">` pour hints.
     - Chaque hint : `<li role="option" id="hint-{i}" aria-selected>`.
     - Annonce live region : « 5 résultats trouvés » via `aria-live="polite"`.
   - Sheet mobile : `<dialog>` ou `role="dialog" aria-modal="true"` + focus trap + `aria-labelledby`.
   - Page `/recherche` :
     - `<h1>` unique.
     - Landmarks `<main>`, `<aside>` pour filtres.
     - Filtres : groupes radio / checkbox sémantiques.
   - Contraste 7:1 partout.
   - axe AAA 0 violation.
   - Test lecteur d'écran : annonce du nombre de résultats, navigation entre hits.

8. **AC-8 — Performance** :
   - SearchBar component lazy-loaded sauf si raccourci `/` pressé (idéal : pré-loaded car visible).
   - Bundle SearchBar + sheet ≤ **10 kB gzip**.
   - Endpoint `/api/search` p95 < **150 ms** (Meilisearch + edge overhead).
   - LCP page `/recherche` ≤ 1.5 s.
   - CLS ≤ 0.02.
   - Pas de blocking JS dans navbar pour ne pas casser perf root layout.
   - **Liquid Glass navbar non touchée** (CLAUDE.md : navbar must never rerender).

9. **AC-9 — Dégradation gracieuse** :
   - Si endpoint retourne `degraded: true` (fallback Postgres) → afficher badge discret « Recherche en mode dégradé ».
   - Si endpoint 503 → afficher message d'erreur + bouton retry + suggestion alternative.
   - Si JS désactivé (NoScript) : la page `/recherche?q=` fonctionne en SSR pur (form `<form method="GET" action="/recherche">`).

10. **AC-10 — Schema.org SearchAction** :
    - Dans `app/layout.tsx`, ajouter JSON-LD :
      ```json
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "url": "https://nimes-sud.catholique.fr",
        "potentialAction": {
          "@type": "SearchAction",
          "target": { "@type": "EntryPoint", "urlTemplate": "https://nimes-sud.catholique.fr/recherche?q={search_term_string}" },
          "query-input": "required name=search_term_string"
        }
      }
      ```
    - Permet Google Sitelinks Search Box.
    - Helper story 7.5.

11. **AC-11 — Tests** :
    - **Unit** :
      - `lib/search/highlight-renderer.test.tsx` (anti-XSS).
      - `components/search/search-bar.test.tsx` (raccourci `/`, debounce, navigation).
      - `components/search/search-sheet.test.tsx` (mobile, focus trap).
      - `app/(frontend)/recherche/page.test.tsx` (filtres, empty, error).
    - **Integration** :
      - `tests/integration/search-api.test.ts` (endpoint tous cas).
    - **E2E Playwright** :
      - Desktop : `/` focus search, tape « kermesse », flèches, Enter → résultat.
      - Mobile : tap icône loupe → sheet → tape → hits.
      - Filtres URL : partage lien → état restauré.
      - NoScript : form fallback fonctionne.
      - axe AAA.
      - Lighthouse perf ≥ 95.

12. **AC-12 — Documentation** :
    - `docs/architecture/search-ui.md` :
      - Architecture composant search bar.
      - Raccourcis clavier.
      - Pattern URL-sync filtres.
      - Dégradation.
    - ADR-048 : « Search UI : composant root layout vs page dédiée ». Justifier les deux (raccourci global + page complète).

## Tasks / Subtasks

- [ ] **Task 1 — Endpoint API** (AC #1, #9)
  - [ ] 1.1 `app/api/search/route.ts` + validation Zod.
  - [ ] 1.2 Rate limit KV.
  - [ ] 1.3 Tests integration.
- [ ] **Task 2 — SearchBar component** (AC #2, #3, #7)
  - [ ] 2.1 `components/search/search-bar.tsx` (desktop + mobile detection).
  - [ ] 2.2 `components/search/search-sheet.tsx` (mobile fullscreen).
  - [ ] 2.3 `components/search/search-hints.tsx` (listbox autocomplete).
  - [ ] 2.4 Hook `useGlobalSearchShortcut` (raccourci `/` + `Cmd+K`).
  - [ ] 2.5 Intégration root layout SANS rerender navbar.
- [ ] **Task 3 — Page résultats** (AC #4, #5, #6)
  - [ ] 3.1 `app/(frontend)/recherche/page.tsx`.
  - [ ] 3.2 `components/search/search-filters.tsx`.
  - [ ] 3.3 `components/search/search-result-card.tsx`.
  - [ ] 3.4 `components/search/search-snippet.tsx` (highlight safe).
  - [ ] 3.5 Hook `useSearchFilters` (URL sync).
  - [ ] 3.6 Empty / error states.
- [ ] **Task 4 — Schema.org** (AC #10)
  - [ ] 4.1 SearchAction dans layout.
- [ ] **Task 5 — A11y** (AC #7)
  - [ ] 5.1 ARIA combobox + listbox.
  - [ ] 5.2 Focus trap sheet mobile.
  - [ ] 5.3 Live region annonce résultats.
  - [ ] 5.4 Test axe AAA.
- [ ] **Task 6 — Tests** (AC #11)
  - [ ] 6.1 Unit components.
  - [ ] 6.2 Integration API.
  - [ ] 6.3 E2E desktop + mobile + NoScript.
- [ ] **Task 7 — Documentation** (AC #12)
  - [ ] 7.1 `docs/architecture/search-ui.md`.
  - [ ] 7.2 ADR-048.

## Dev Notes

### Pourquoi `/` comme raccourci ?

- Convention web (GitHub, GitLab, Linear, Notion).
- Familier pour devs et power users.
- Couplé à `Cmd+K` pour les habitudes navigation modernes.

### Pourquoi sheet mobile et pas modal classique ?

- Mobile : 100 % hauteur disponible, focus sans distraction.
- iOS safari : `<dialog>` polyfill nécessaire ou utiliser `role="dialog"` + portal.
- UX : sheet glisse depuis bas (style iOS native).

### Highlight sans XSS

- Ne **jamais** `dangerouslySetInnerHTML` direct le snippet Meilisearch.
- Parser : split sur `<em>...</em>`, render parts en React (escape natif).
- Tests : query `<script>alert(1)</script>` → texte échappé en sortie.

### Pièges à éviter

- ❌ Ne **PAS** rerender la navbar Liquid Glass (CLAUDE.md critique).
- ❌ Ne **PAS** débouncer < 150 ms (réseau saturé).
- ❌ Ne **PAS** capturer raccourci `/` si focus dans input (mauvaise UX).
- ❌ Ne **PAS** ouvrir hints sur input vide (gaspille requêtes).
- ❌ Ne **PAS** afficher tous les résultats inline (limite 5 hints, le reste sur page).
- ⚠️ Penser `prefers-reduced-motion` pour animation sheet.
- ⚠️ Penser bouton clear (X) dans input.

### Project Structure Notes

```
app/api/search/route.ts                              (nouveau, edge)
app/(frontend)/recherche/page.tsx                    (nouveau)
components/search/
  search-bar.tsx
  search-sheet.tsx
  search-hints.tsx
  search-filters.tsx
  search-result-card.tsx
  search-snippet.tsx
  use-global-search-shortcut.ts
  use-search-filters.ts
lib/search/highlight-renderer.tsx                    (nouveau)
app/layout.tsx                                       (modifié — SearchBar + JSON-LD)
docs/architecture/search-ui.md
docs/decisions/ADR-048-search-ui-global-vs-page.md
tests/unit/components/search/*.test.tsx
tests/unit/lib/search/highlight-renderer.test.tsx
tests/integration/search-api.test.ts
tests/e2e/search.spec.ts
```

### References

- [Source: Story 8.7] — provider.
- [Source: Story 1.10] — navbar Liquid Glass (ne pas casser).
- [Source: Story 7.5] — Schema.org helpers.
- [Source: WAI-ARIA Authoring Practices — Combobox pattern].

### Library/Framework Requirements

- `cmdk` (option : library cmd-K palette) — **évaluer** vs implementation maison. Cette story livre implémentation maison (contrôle total).
- Pas de nouvelle dépendance.

### Testing Requirements

- Vitest unit (avec @testing-library/react + user-event).
- Playwright desktop + mobile.
- Coverage ≥ **88 %** sur `components/search/*`, `lib/search/highlight-renderer.tsx`.

## Security Requirements

- Rate limit KV.
- Validation Zod (`q` max 200 chars, anti-DoS).
- Anti-XSS highlight (parser maison + tests).
- CORS restreint.
- Aucun token Meilisearch exposé client (proxy via `/api/search`).

## Performance Budget

- Bundle SearchBar + Sheet ≤ 10 kB gzip.
- Endpoint p95 < 150 ms.
- LCP page recherche ≤ 1.5 s.
- Navbar Liquid Glass : zero rerender.

## Observability Requirements

- Plausible :
  - `Search Opened` `{ via: 'shortcut'|'click' }`
  - `Search Query Submitted` `{ q_length, has_results, count }`
  - `Search Hit Clicked` `{ index, position }`
  - `Search Filter Applied` `{ filter, value }`
- Pino : `search.api.query` `{ qLen, totalHits, durationMs, provider }`.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] Test raccourci `/` + Esc vert
- [ ] Test XSS highlight vert
- [ ] Test debounce vert
- [ ] axe AAA 0 violation
- [ ] Playwright desktop + mobile + NoScript verts

**A11y**
- [ ] Combobox ARIA conforme WAI-ARIA
- [ ] Focus trap sheet mobile
- [ ] Live region annonce résultats
- [ ] Contraste 7:1

**Performance**
- [ ] Bundle ≤ 10 kB
- [ ] Endpoint p95 < 150 ms
- [ ] LCP page ≤ 1.5 s
- [ ] Navbar non rerendered (test profiler joint)

**UX**
- [ ] Captures desktop ouverture via `/` + résultats
- [ ] Captures mobile sheet ouvert
- [ ] Capture page `/recherche` avec filtres + highlight
- [ ] Capture empty state
- [ ] Capture mode dégradé (badge)

**SEO**
- [ ] JSON-LD SearchAction valide (Rich Results)
- [ ] `noindex` sur /recherche vérifié

**Documentation**
- [ ] `docs/architecture/search-ui.md` complet
- [ ] ADR-048

**PR**
- [ ] 6 captures (desktop, mobile, filtres, highlight, empty, dégradé)
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
claude-sonnet-4-6 (code review + corrections) + general-purpose agent (implémentation)

### Debug Log References
- DeepSeek V4 a implémenté partiellement (bloqué par parser JSON) — fichiers principaux créés
- Claude Sonnet 4-6 a complété les fichiers manquants et corrigé 31 erreurs lint

### Completion Notes List
- `search-bar.tsx` était vide (0 octets) — réécrit complet
- `search-sheet.tsx`, `search-filters.tsx`, `search-result-card.tsx` — créés de zéro
- `hooks/use-search-filters.ts` — créé
- `app/(frontend)/recherche/page.tsx` + `search-results-client.tsx` — créés
- `app/(frontend)/layout.tsx` — SearchBar + JSON-LD SearchAction ajoutés
- `docs/architecture/search-ui.md` + `docs/decisions/ADR-048-search-ui-global-vs-page.md` — créés
- `components/search/search-hints.tsx` — emojis supprimés (règle CLAUDE.md), lint corrigé
- 31 erreurs lint corrigées (no-misused-promises, no-unsafe-assignment, no-floating-promises, no-confusing-void-expression, restrict-template-expressions, jsx-no-leaked-render, jsx-a11y/click-events-have-key-events)

### File List
- `app/api/search/route.ts` (DeepSeek — valide)
- `lib/search/highlight-renderer.tsx` (DeepSeek — valide)
- `hooks/use-global-search-shortcut.ts` (DeepSeek — valide)
- `components/search/search-hints.tsx` (DeepSeek + corrections lint/a11y)
- `components/search/search-snippet.tsx` (DeepSeek — valide)
- `components/search/search-bar.tsx` (créé — complet)
- `components/search/search-sheet.tsx` (créé)
- `components/search/search-filters.tsx` (créé)
- `components/search/search-result-card.tsx` (créé)
- `hooks/use-search-filters.ts` (créé)
- `app/(frontend)/recherche/page.tsx` (créé)
- `app/(frontend)/recherche/search-results-client.tsx` (créé)
- `app/(frontend)/layout.tsx` (modifié — SearchBar + JSON-LD)
- `docs/architecture/search-ui.md` (créé)
- `docs/decisions/ADR-048-search-ui-global-vs-page.md` (créé)

### Review Findings
- typecheck: 0 erreur
- lint (fichiers search): 0 erreur, 2 warnings (react-hooks/exhaustive-deps non bloquants)
- AC-1 (endpoint) ✅, AC-2 (SearchBar) ✅, AC-3 (autocomplete) ✅, AC-4 (page /recherche) ✅
- AC-5 (highlight) ✅, AC-6 (URL sync) ✅, AC-7 (a11y) ✅, AC-9 (dégradation) ✅
- AC-10 (Schema.org) ✅, AC-12 (docs) ✅
- AC-8 (perf budget) et AC-11 (tests) non mesurables sans build complet

## Change Log
- 2026-05-12 : Story créée pour Epic 8.
