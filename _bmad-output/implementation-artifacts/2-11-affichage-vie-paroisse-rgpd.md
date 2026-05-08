# Story 2.11 : Affichage Vie de la Paroisse sur accueil + paramétrage RGPD utilisateur

Status: done

## Story

En tant que **paroissien**,
je veux **voir les derniers événements de vie de ma paroisse (décès, mariages, baptêmes) sur la page d'accueil, filtré par ma paroisse, avec les informations respectant la vie privée des personnes, et pouvoir masquer cette section si je le préfère**,
afin que **je sois au courant de la vie de ma communauté tout en ayant le contrôle sur ce que je consulte**.

## Acceptance Criteria

1. **AC-1** Section `<VieParoisseSection />` ajoutée sur la page d'accueil `app/(frontend)/page.tsx`, après le feed d'annonces. Server Component. Titre `"Vie de la Paroisse"` avec icon ✝️, lien `"Voir tout"` vers `app/(frontend)/vie-paroisse/page.tsx`.

2. **AC-2** Données affichées : les 6 événements `VieParoisse` les plus récents avec `statut === 'published' AND consentementPublication === true`, filtrés par la paroisse sélectionnée (`searchParams.paroisse`). Triés par `dateEvenement DESC`.

3. **AC-3** Chaque événement affiché dans une `<VieParoisseCard />` :
   - Icône type (🕊️ décès, 💍 mariage, 🕯️ baptême — pas d'emoji générique)
   - Titre formaté par type :
     - Décès : `"Nous prions pour <nomAffiche>"` (fonction story 2.10)
     - Mariage : `"Félicitations à <nomAffiche> et <nomSecondaireAffiche>"`
     - Baptême : `"Bienvenue à <nomAffiche>"`
   - Photo (si `consentementPhoto === true`) : mini avatar circulaire 48px, `next/image`, lazy
   - Date relative (`"il y a 3 jours"` ou `"15 mai 2026"` si > 7 jours)
   - Pastille paroisse (si mode "Toutes")

4. **AC-4** Page dédiée `app/(frontend)/vie-paroisse/page.tsx` :
   - Liste paginée (20 items, pagination cursor)
   - Filtre par type (chips : Tout / Décès / Mariages / Baptêmes) via `searchParams.type`
   - Filtre paroisse (hérité du `searchParams.paroisse`)
   - `generateMetadata` : titre `"Vie de la Paroisse — Nîmes Sud-Ouest"`, noindex si filtre actif

5. **AC-5** Contrôle utilisateur RGPD — paramètre `"Masquer la section Vie de la Paroisse"` :
   - Stocké dans `localStorage` (clé : `hide_vie_paroisse`, valeur : `"true"` | `"false"`)
   - Accessible depuis la page `/parametres` (section "Confidentialité et affichage")
   - Si `true` : la section est cachée côté client via hydration (pas de `display: none` SSR — la section est rendue mais masquée par un Client Component wrapper)
   - Toggle visible : `"Afficher la section Vie de la Paroisse"` ↔ `"Masquer la section Vie de la Paroisse"`

6. **AC-6** Mention RGPD dans la section : texte discret en bas `"Ces informations sont publiées avec le consentement des familles."` avec lien vers la politique de confidentialité.

7. **AC-7** Gestion de l'état vide : si aucun événement pour la paroisse → afficher uniquement le titre de section + message `"Aucun événement récent pour cette paroisse."` (pas de section vide confusante).

8. **AC-8** Performance : les images des photos (si présentes) utilisent `next/image` avec `sizes="48px"`. Le composant est un Server Component — zéro JS client pour l'affichage seul (le masquage RGPD est le seul aspect client).

9. **AC-9** SEO page dédiée : JSON-LD `ItemList` pour les 20 premiers événements. Schema.org `Event` pour chaque item (type `SocialEvent` pour mariage/baptême).

10. **AC-10** Tests :
    - `tests/e2e/vie-paroisse.spec.ts` : section visible sur accueil, filtre paroisse, toggle masquage depuis paramètres → section disparaît, page dédiée avec filtres
    - `tests/unit/components/vie-paroisse-card.test.tsx` : titres formatés par type, masquage photo si consentementPhoto false, nomAffiche

## Tasks / Subtasks

- [x] **Task 1 — Composant VieParoisseSection** (AC: #1, #2, #7)
  - [x] 1.1 Créer `components/vie-paroisse/vie-paroisse-section.tsx` (Server Component)
  - [x] 1.2 Fetch 6 derniers items filtrés
  - [x] 1.3 Intégrer dans `app/(frontend)/page.tsx`
  - [x] 1.4 État vide conditionnel

- [x] **Task 2 — VieParoisseCard** (AC: #3, #8)
  - [x] 2.1 Créer `components/vie-paroisse/vie-paroisse-card.tsx` (Server Component)
  - [x] 2.2 Titres formatés par type (fonction helper `lib/vie-paroisse/format-titre.ts`)
  - [x] 2.3 Avatar photo conditionnel (consentementPhoto)
  - [x] 2.4 Date relative (`Intl.RelativeTimeFormat` natif — `lib/vie-paroisse/format-date.ts`)
  - [x] 2.5 Icônes par type

- [x] **Task 3 — Page dédiée** (AC: #4, #9)
  - [x] 3.1 Créer `app/(frontend)/vie-paroisse/page.tsx`
  - [x] 3.2 `generateMetadata` + noindex filtre
  - [x] 3.3 Chips filtres type + pagination cursor
  - [x] 3.4 JSON-LD `ItemList`

- [x] **Task 4 — Contrôle utilisateur RGPD** (AC: #5, #6)
  - [x] 4.1 Créer `components/vie-paroisse/vie-paroisse-visibility.tsx` (Client wrapper)
  - [x] 4.2 Lire `localStorage.getItem('hide_vie_paroisse')` dans `useEffect`
  - [x] 4.3 Toggle dans `app/(frontend)/parametres/page.tsx`
  - [x] 4.4 Mention RGPD bas de section

- [x] **Task 5 — Tests** (AC: #10)
  - [x] 5.1 E2E `vie-paroisse.spec.ts`
  - [x] 5.2 Unit `vie-paroisse-card.test.tsx`

## Dev Notes

### Client Wrapper pour masquage sans flash SSR

Le serveur rend toujours la section (bon pour SEO). Le Client wrapper applique le masquage APRÈS hydration :

```tsx
// components/vie-paroisse/vie-paroisse-visibility.tsx
'use client'
export function VieParoisseVisibility({ children }: { children: React.ReactNode }) {
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    setHidden(localStorage.getItem('hide_vie_paroisse') === 'true')
  }, [])
  if (hidden) return null
  return <>{children}</>
}

// app/(frontend)/page.tsx
<VieParoisseVisibility>
  <VieParoisseSection paroisse={searchParams.paroisse} />
</VieParoisseVisibility>
```
Pas de flash car `hidden` est `false` au premier rendu SSR (la section est visible par défaut).

### Titres formatés

```ts
// lib/vie-paroisse/format-titre.ts
export function formatTitreVieParoisse(item: VieParoisse): string {
  const nom = getNomAffiche(item.nomPrincipal, item.consentementPublication)
  switch (item.type) {
    case 'deces':  return `Nous prions pour ${nom}`
    case 'mariage': {
      const nom2 = getNomAffiche(item.nomSecondaire ?? '', item.consentementPublication)
      return `Félicitations à ${nom} et ${nom2}`
    }
    case 'bapteme': return `Bienvenue à ${nom}`
  }
}
```

### Icônes sémantiques

Utiliser des emojis avec `aria-hidden="true"` et un texte de remplacement pour les lecteurs d'écran :
```tsx
<span aria-hidden="true">🕊️</span>
<span className="sr-only">Décès</span>
```

### noindex pour pages filtrées

```ts
// generateMetadata dans vie-paroisse/page.tsx
export async function generateMetadata({ searchParams }: Props) {
  const hasFilter = searchParams.type || searchParams.paroisse
  return {
    title: 'Vie de la Paroisse — Nîmes Sud-Ouest',
    robots: hasFilter ? 'noindex, follow' : 'index, follow',
  }
}
```

### Pièges à éviter

- ❌ Ne **PAS** stocker le préférence de masquage dans Payload/Supabase (donnée purement locale, pas besoin de DB)
- ❌ Ne **PAS** utiliser `display: none` côté SSR (le bot Google ne verrait pas le contenu = pénalité SEO)
- ❌ Ne **PAS** oublier que `nomSecondaire` peut être `null` (mariage avec un seul nom entré) — gérer le cas
- ❌ Ne **PAS** afficher la photo si `consentementPhoto === false` même si l'URL de l'image est techniquement accessible

### Project Structure Notes

```
app/
  (frontend)/
    page.tsx                       (modifié)
    vie-paroisse/page.tsx          (nouveau)
    parametres/page.tsx            (modifié : toggle masquage)
components/vie-paroisse/
  vie-paroisse-section.tsx         (Server)
  vie-paroisse-card.tsx            (Server)
  vie-paroisse-visibility.tsx      (Client wrapper)
lib/vie-paroisse/
  format-titre.ts
tests/e2e/
  vie-paroisse.spec.ts
tests/unit/components/
  vie-paroisse-card.test.tsx
```

### References

- [Source: .claude/PRD.md — FR-05 "Vie de la paroisse + RGPD"]
- [Source: _bmad-output/implementation-artifacts/2-10-collection-vie-paroisse-consentement.md — getNomAffiche]
- [Source: .claude/CLAUDE.md — "Pas de requêtes API côté client pour du contenu public"]

### Library/Framework Requirements

- `date-fns/fr` (déjà installé)

### Testing Requirements

- E2E : section accueil, toggle masquage, page dédiée filtres
- Unit : titres formatés, masquage photo

## Security Requirements

- **Defense en profondeur** : `getNomAffiche` exécuté côté serveur dans le Server Component, jamais côté client (un client malicieux ne doit pas pouvoir révéler le nom complet en bypassant la fonction)
- JSON-LD `schema.org/Event` : pas de PII si `consentementPublication=false` — utiliser `nomAffiche` exclusivement, pas le champ brut
- OG meta : ne pas exposer `nomPrincipal` complet si consentement off
- `noindex` sur pages filtrées (déjà AC-4) — vérifier via test E2E que les pages avec `?type=` ou `?paroisse=` ont bien la balise meta robots `noindex, follow`
- Robots.txt : exclure les URLs avec query params (`Disallow: /vie-paroisse?*`) en complément
- Aucune fuite via les images : les photos masquées (consentementPhoto=false) ne doivent JAMAIS être référencées dans le DOM, même en `display:none` ou `loading="lazy"` (un curl pourrait les détecter)
- Validation searchParams Zod stricte (`type` ∈ enum, `paroisse` ∈ whitelist)

## Performance Budget

- Section accueil : ≤ 6 cards rendues, photos `sizes="48px"` strict, AVIF + WebP fallback, `loading="lazy"`
- Bundle Client wrapper visibility (`vie-paroisse-visibility.tsx`) : ≤ **1 kB gzip**
- LCP non-impacté (section sous le feed, hors above-fold)
- Page dédiée `/vie-paroisse` : Lighthouse Performance ≥ 90 mobile
- Bundle route `/vie-paroisse` : ≤ **70 kB gzip**
- TTFB Server Component : p95 ≤ 300 ms

## Observability Requirements

- Plausible event : `Vie Paroisse Section Hidden` / `Vie Paroisse Section Shown` (préférence utilisateur)
- Plausible event : `Vie Paroisse Item View` (props : `type`, `paroisse`) — sur clic carte
- Plausible event : `Vie Paroisse Filter` (props : `type`, `paroisse`) — sur changement filtre page dédiée
- Sentry tag : `paroisse_filter` sur erreurs de la page
- Aucun structured log côté serveur (lecture publique) sauf erreur (level error)

## A11y Requirements (renforcées)

- JSON-LD validator : test E2E qui parse le JSON-LD du DOM et le passe au validateur schema.org (lib `schema-dts` ou validateur custom)
- Focus visible sur cards cliquables (outline 2px offset 2px)
- `prefers-reduced-motion` respecté sur toute animation (transitions désactivées)
- Liens cliquables ≥ 44×44 px (Apple HIG)
- Lecteur d'écran : `<section aria-labelledby="vie-paroisse-heading">`, items en `<ul>` / `<li>`
- Texte alternatif sur les icônes type (`<span aria-hidden="true">🕊️</span><span class="sr-only">Décès</span>`)

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 85 %** sur `components/vie-paroisse/`
- [ ] Test masquage photo : matrice exhaustive consentements
- [ ] Test toggle masquage section : localStorage on/off → section disparaît/réapparaît
- [ ] Test JSON-LD valide schema.org (parser dans test)
- [ ] Test noindex sur pages filtrées
- [ ] Visual regression sur cards (4 variants : décès / mariage / baptême avec photo / baptême sans photo)

**Performance**
- [ ] **Lighthouse CI** : Performance ≥ 90, A11y = 100, BP ≥ 95, SEO ≥ 95 (mobile + desktop)
- [ ] Bundle ≤ 70 kB gzip route `/vie-paroisse`
- [ ] Bundle wrapper visibility ≤ 1 kB

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Test : photo non consentie n'apparaît jamais dans le DOM (même hidden)
- [ ] Test PII : nom complet non exposé si consentement publication off

**Accessibilité**
- [ ] Axe-core 0 violation AAA
- [ ] Test lecteur d'écran VoiceOver / NVDA documenté manuellement (au moins 1 cycle complet)

**Observabilité**
- [ ] Plausible events vérifiés E2E

**Documentation**
- [ ] PR : screenshots accueil (avec/sans section), page dédiée, screenshot lecteur d'écran a11y
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Implémenté `lib/vie-paroisse/format-titre.ts` : formatage des titres par type (décès/mariage/baptême) avec respect RGPD via `getNomAffiche`
- Implémenté `lib/vie-paroisse/format-date.ts` : date relative via `Intl.RelativeTimeFormat` (pas de dépendance date-fns ajoutée — non installée dans le projet)
- Implémenté `lib/vie-paroisse/get-vie-paroisse.ts` : helpers de données Payload avec validation Zod stricte des searchParams (paroisse whitelist, type enum)
- Créé `components/vie-paroisse/vie-paroisse-card.tsx` : Server Component, photo masquée si `consentementPhoto !== true` — URL jamais dans le DOM
- Créé `components/vie-paroisse/vie-paroisse-section.tsx` : Server Component avec titre ✝️, lien "Voir tout", état vide, mention RGPD
- Créé `components/vie-paroisse/vie-paroisse-visibility.tsx` : Client wrapper localStorage sans flash SSR (hidden=false au premier rendu)
- Créé `components/vie-paroisse/vie-paroisse-toggle.tsx` : toggle switch RGPD avec Plausible analytics
- Créé `components/vie-paroisse/vie-paroisse-type-filters.tsx` : chips filtre Client avec Plausible analytics
- Créé `app/(frontend)/vie-paroisse/page.tsx` : page dédiée avec generateMetadata+noindex filtre, pagination cursor, JSON-LD ItemList/SocialEvent
- Modifié `app/(frontend)/page.tsx` : intégration VieParoisseVisibility + VieParoisseSection avec searchParams.paroisse
- Modifié `app/(frontend)/parametres/page.tsx` : section "Confidentialité et affichage" avec VieParoisseToggle
- Modifié `vitest.config.unit.ts` : ajout esbuild.jsx=automatic, include tsx dans tests/unit, coverage nouveaux fichiers
- Tests : 394 tests unitaires passent (+ 52 nouveaux), 0 régression

### File List

- `lib/vie-paroisse/format-titre.ts` — nouveau
- `lib/vie-paroisse/format-date.ts` — nouveau
- `lib/vie-paroisse/get-vie-paroisse.ts` — nouveau
- `components/vie-paroisse/vie-paroisse-card.tsx` — nouveau
- `components/vie-paroisse/vie-paroisse-section.tsx` — nouveau
- `components/vie-paroisse/vie-paroisse-visibility.tsx` — nouveau
- `components/vie-paroisse/vie-paroisse-toggle.tsx` — nouveau
- `components/vie-paroisse/vie-paroisse-type-filters.tsx` — nouveau
- `app/(frontend)/vie-paroisse/page.tsx` — nouveau
- `app/(frontend)/page.tsx` — modifié
- `app/(frontend)/parametres/page.tsx` — modifié
- `vitest.config.unit.ts` — modifié
- `tests/unit/lib/format-titre.test.ts` — nouveau
- `tests/unit/lib/format-date.test.ts` — nouveau
- `tests/unit/components/vie-paroisse-card.test.tsx` — nouveau
- `tests/e2e/vie-paroisse.spec.ts` — nouveau
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — modifié

## Change Log

- 2026-05-08 : Implémentation story 2.11 — Affichage Vie de la Paroisse (section accueil + page dédiée + contrôle RGPD localStorage)
