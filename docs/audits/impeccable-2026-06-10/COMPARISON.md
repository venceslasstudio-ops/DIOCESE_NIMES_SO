# Refonte UI/UX majeure — 2026-06-10

Branche : `feat/refonte-ui-2026-06`. Cadrage validé par le user le 2026-06-10
(libs maximales, Liturgie des Heures complète, images committées, dock animé,
budget scripts relevé à 400 KB, **dark mode mis en pause** : thème clair par défaut).

## Livré

### Fondations

- **Motion 12** installé (moteur d'animation unique), tree-shaké via
  `optimizePackageImports`. Vocabulaire partagé `lib/motion/` : durées/easings
  miroir des tokens CSS, springs, variants (fadeInUp, stagger),
  `useAppReducedMotion` (média query + override app `data-reduced-motion`).
- **Fix cascade majeur** : les styles d'éléments de `globals.css` (h1-h4, body,
  p/li/dd) passent dans `@layer base` — hors layer ils écrasaient TOUTES les
  utilities Tailwind de l'app (`text-[40px]` inopérant partout). La préférence
  taille de texte ne force plus `span`/`article`.
- Budget Lighthouse : scripts 250→400 KB, total 800→950 KB (décision user).

### Dock nav (remplace AuraBottomNav)

`components/navbar/dock-nav.tsx` : dock flottant centré, magnification au
pointeur (desktop), indicateur actif glissant (layoutId), entrée spring, badge
animé. Tout débrayé par `useAppReducedMotion`. AuraBottomNav conservée en
référence.

### Composants d'effets (`components/effects/`)

Ports re-skinnés Lumineux : `FadeIn`/`FadeGroup`/`FadeItem` (whileInView,
`amount:'some'` pour les conteneurs plus hauts que le viewport), `BlurText`
(React Bits, sans gradient ni bounce), `SpotlightCard` (Aceternity, halo sage,
pointeur fin), `AnimatedNumber` (Magic UI). Playground dev-only : `/dev/effets`.

### Section Prier — refonte totale

- `lib/aelf` réécrit : **fix du bug bloquant** (schéma Zod refusait
  `titre: null` → la page était morte), schémas tolérants, client générique
  messes + offices, cache DB composite (`office:date`), clé ISR v2.
- **Liturgie des Heures** : onglets Messe | Laudes | Vêpres | Complies
  (normalisation en sections ordonnées, antiennes attachées aux
  psaumes/cantiques).
- **Navigation par date** (hier/demain/sélecteur natif, bornée ±1 an).
- Messes multiples rendues, métadonnées liturgiques (semaine, année férial).
- Prose liturgique : `.lecture-prose` 16.5px/1.75, 65ch, numéros de versets
  sage en exposant, antiennes Fraunces italique. Barre de progression de
  lecture.
- Fallback iframe aelf.org supprimé → empty state premium.
- Route `/api/aelf/lectures/[date]?office=` : le cache offline du SW
  (déjà configuré, route manquante) fonctionne enfin.
- Lien homélie → lectures du jour.
- Tests : aelf-client réécrit (11) + aelf-offices (3).

### Images libres de droits

10 illustrations curées (Wikimedia/Openverse, CC0/BY/BY-SA vérifiées),
WebP 1400-1600w + 640w dans `public/images/illustrations/`, catalogue typé
`lib/images/catalog.ts` (source de vérité), crédits rendus sur
/mentions-legales. Sélection : vitrail, Sénanque+lavande, Pont du Gard,
oliviers Van Gogh, cierges de Lourdes, Maison Carrée, Valensole, nef romane,
chemin de lumière, croix aux cierges.

### Pages

- **/communaute** : photo Sénanque fondue dans le hero calendrier,
  destinations en stagger + spotlight, fix `main` dupliqué.
- **/paroisses** : nouvel index (5 cartes photo, pastille couleur
  territoriale, fallback illustration par paroisse).
- **Accueil** : entrées animées (hero scale, strip décalé), verset évangile
  purgé de son HTML brut (bug latent exposé par le fix Zod).
- **Heroes engagement** : `EngagementHero` accepte une illustration fondue —
  dons (Van Gogh), démarches (vitrail), équipe (Maison Carrée), vie-paroisse
  (nef). Veille-obsèques volontairement sans photo.
- **Empty states** : `EmptyBrandState` partagé (croix ochre, Fraunces
  italique, CTA ghost) sur notifications + messagerie.

### 3e vague impeccable (P1)

- side-tab borders retirés (4 écrans /c) + bounce-easing supprimé —
  détecteur à 0 sur ces règles.
- ParishSelector masqué sur les routes périphériques.
- Compteurs placeholder 0/0 retirés des cartes annonces.
- Em-dashes purgés de la copy visible.

## Vérifications

- `tsc --noEmit` propre, ESLint propre (pre-commit).
- **2307 tests unitaires verts** (0 échec).
- `next build` production OK — First Load JS partagé **197 kB** (budget 400).
- **137 tests visuels verts**, baseline régénérée (iPhone 14 + Pixel 7).
- Contrôle navigateur systématique à chaque étape (screenshots dans le
  process), pages auth vérifiées connecté (dev bypass).

## Reste à faire (hors périmètre de cette passe)

- Unification des composants dupliqués (LumineuxButton, ParoisseSelector,
  LiturgicalQuoteCard, utilities font-display) — chip de tâche spawné.
- Dark mode : EN PAUSE sur décision user (3 mocks de direction dans
  `mocks-dark/` prêts pour trancher plus tard).
- /c contributeur : déjà très abouti, pas de refonte nécessaire.
- Lighthouse CI complet + audit a11y automatisé sur environnement de preview.
