# Story 7.3 : Onboarding PWA 4 écrans (valeur + paroisse + notifs + CGU) skippable

Status: ready-for-dev

## Story

En tant que **nouveau paroissien connecté pour la première fois**,
je veux **un onboarding court de 4 écrans (valeur, choix de paroisse, activation notifications, acceptation CGU/confidentialité) — fluide, skippable, mémorisé**,
afin de **comprendre la promesse de l'app, lier mon compte à ma paroisse, et accepter le cadre légal sans subir un mur de texte**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.4 (Supabase Auth bridge — `acceptedCguVersion`, `acceptedConfidentialiteVersion`).
  - Story 1.5 (Globals `LegalTexts` — `cguVersion`, `confidentialiteVersion`, contenus markdown).
  - Story 1.7 (Utilisateurs — relation `paroisse`).
  - Story 1.17 (onboarding stub — **à remplacer** entièrement par cette story).
  - Story 5.1 (subscription Web Push — `/api/push/subscribe`).
  - Story 5.4 (préférences notifs granulaires — `/api/preferences/notifications` ou `/api/preferences`).
  - Story 5.6 (détection iOS non installé — réutiliser la logique d'instruction install).
- **Couplages** :
  - Story 7.1 (home) — l'onboarding redirige vers `/` après complétion ; la home lit `localStorage.welcomeShown` pour afficher le toast.
  - Story 9.7 (templates légaux) — la version des CGU est gérée là.
  - Story 6.6 (privacy prefs) — l'écran 4 peut linker vers le détail des consentements optionnels.
- **Source de vérité** : pas de collection dédiée. La complétion s'exprime via `Utilisateurs.acceptedCguVersion !== null && Utilisateurs.paroisse !== null`.
- **Hors-périmètre** :
  - Onboarding pré-login (anonyme, ex. landing page) — pas dans cette story (création de compte gérée par story 1.17 `/connexion`).
  - Édition des CGU (story 9.7).

## Acceptance Criteria

1. **AC-1 — Détermination du besoin d'onboarding** :
   - Helper serveur `lib/onboarding/needs-onboarding.ts` :
     ```ts
     export function needsOnboarding(user: User, legal: LegalTexts): {
       needed: boolean
       missingSteps: Array<'paroisse' | 'cgu' | 'confidentialite'>
     }
     ```
   - Logique :
     - `paroisse` requis si `user.paroisse === null`.
     - `cgu` requis si `user.acceptedCguVersion !== legal.cguVersion`.
     - `confidentialite` requis si `user.acceptedConfidentialiteVersion !== legal.confidentialiteVersion`.
   - Si **aucun** missing → `needed = false`.
   - **Idempotent** : un utilisateur déjà onboarded ne doit JAMAIS revoir l'onboarding sauf bump de version CGU/conf.
   - Si **bump CGU/conf seul** (paroisse OK) → onboarding **réduit** à l'écran 4 (acceptation) directement, pas les 3 autres.

2. **AC-2 — Route et garde** :
   - Page `app/(frontend)/onboarding/page.tsx` (à **réécrire**).
   - `metadata.robots = { index: false }` (préserver).
   - SSR :
     - Si `user === null` → `redirect('/connexion?next=/onboarding')`.
     - Si `needsOnboarding(user, legal).needed === false` → `redirect(safeNext)` (le `next` query, validé `startsWith('/') && !startsWith('//')`).
   - **Pas d'accès direct à un écran spécifique via URL** (`/onboarding/2`) — le flow est piloté par state. URL reste `/onboarding`.

3. **AC-3 — Layout du flow** :
   - Carte centrée, max 420 px de large, hauteur dynamique selon écran (pas de scroll interne sauf si viewport mobile très court < 600 px → scroll vertical).
   - **Header** persistant : logo brand + indicateur de progression (4 étapes en dots) + bouton "Passer" (skip — voir AC-7).
   - **Footer** persistant : bouton "Précédent" (sauf étape 1) + bouton "Suivant" / "Terminer".
   - Transitions entre écrans : slide horizontal 280ms `cubic-bezier(0.22, 1, 0.36, 1)`. **Désactivé sous `prefers-reduced-motion`** (changement instantané).
   - Pas de Lottie ni de WebGL (charge battery, pas justifié). Illustrations SVG inline ≤ 4 kB chacune.

4. **AC-4 — Écran 1 : Valeur** :
   - Headline : `« Bienvenue dans la paroisse Nîmes Sud-Ouest »` (Playfair Display 28 px mobile / 36 px desktop).
   - Sous-titre : `« Ta paroisse à portée de main : annonces, prière, événements, communauté. »` (Geist 15 px).
   - Illustration : SVG décoratif (croix stylisée + soleil — inspirée de la palette Aura).
   - 3 bullet points icônés :
     1. 📿 `Lectures du jour, homélies, intentions`
     2. 📅 `Calendrier, événements, inscriptions`
     3. 🔔 `Notifications de ta paroisse uniquement`
   - Pas d'input ; juste **« Suivant »**.

5. **AC-5 — Écran 2 : Choix de paroisse** :
   - Headline : `« Quelle est ta paroisse principale ? »`.
   - Sous-titre : `« Tu pourras la changer à tout moment. Tu peux aussi suivre les 5 paroisses depuis la page d'accueil. »`.
   - Liste radio des 5 paroisses (réutiliser `<ParishSelector>` story 2.1 en `mode="radio-list"` si supporté, sinon créer un sous-composant `<ParishRadioList>` dans `components/onboarding/parish-radio-list.tsx`).
   - Format de chaque ligne : dot couleur (12 px) + nom + petite adresse (1 ligne grise).
   - Validation : `Suivant` désactivé tant qu'aucune n'est sélectionnée.
   - Bouton secondaire `« Choisir plus tard »` → laisse `paroisse = null`, mais bloque la complétion globale → **inquiétant** : on **n'autorise pas** « Choisir plus tard » à cette étape sauf si on déclenche le **skip global** (cf. AC-7).
     - **Décision finale** : pas de "plus tard" à cette étape. Si l'utilisateur ne veut pas choisir maintenant, il utilise le bouton **« Passer »** global de l'en-tête, qui :
       - Marque `localStorage.onboardingSkipped=<userId>` (signal client uniquement, pas en DB).
       - Redirige `/`.
       - `paroisse` reste `null` → la home propose un sélecteur visible et un encart "Choisis ta paroisse" persistant tant que `paroisse === null`.
     - Le bouton "Passer" est **clair** ("Passer cette étape pour l'instant"), pas caché.

6. **AC-6 — Écran 3 : Notifications** :
   - Headline : `« Reste connecté »`.
   - Sous-titre : `« Reçois les annonces importantes de ta paroisse. Tu choisis quoi recevoir. »`.
   - Détection plateforme (côté serveur via `userAgent` + côté client via `Notification` API) :
     - **Web (desktop, Android)** :
       - Bouton primaire `« Activer les notifications »`.
       - Au clic : `Notification.requestPermission()`. Si `granted` → POST `/api/push/subscribe` (story 5.1) + POST `/api/preferences/notifications` (story 5.4) avec defaults activés `{ push: true, email: false }`.
       - Si `denied` → message "Tu pourras activer dans Paramètres > Notifications" + lien `/parametres/notifications`.
       - Si `default` (refusé sans choisir, popup natif fermé) → on reste sur écran, l'utilisateur peut ressayer ou Suivant.
     - **iOS non installé en PWA** :
       - Pas de bouton "Activer" (impossible sans installation).
       - Message + instructions visuelles : "Pour recevoir les notifications, ajoute l'app à ton écran d'accueil : appuie sur le bouton **Partager** ⤴, puis **Sur l'écran d'accueil**" + miniature illustration Safari (réutiliser le composant `<IosInstallInstructions>` story 5.6 s'il existe ; sinon créer une variante mini).
       - Bouton secondaire : `« Je le ferai plus tard »` qui passe à l'étape 4.
     - **iOS installé en PWA** :
       - Comportement identique à Web.
   - Composant `<NotificationOptInStep>` (client `'use client'`) avec gestion d'état "granted / denied / unsupported / pending".
   - **Suivant** toujours actif (notif est opt-in, pas obligatoire).

7. **AC-7 — Écran 4 : CGU & Confidentialité** :
   - Headline : `« Quelques règles pour vivre ensemble »`.
   - Sous-titre : `« Avant de continuer, prends connaissance de nos engagements. »`.
   - 2 checkboxes :
     1. `[ ] J'ai lu et j'accepte les `<a href="/legal/cgu" target="_blank">`Conditions Générales d'Utilisation</a>` (version <legal.cguVersion>)`.
     2. `[ ] J'ai lu et j'accepte la `<a href="/legal/confidentialite" target="_blank">`Politique de Confidentialité</a>` (version <legal.confidentialiteVersion>)`.
   - Liens ouvrent dans un nouvel onglet (rel="noopener noreferrer ugc"). Texte de chaque page = Markdown depuis `LegalTexts` (story 1.5).
   - **Bouton "Terminer"** activé uniquement si les 2 checkboxes sont cochées.
   - Au clic :
     - POST `/api/onboarding/complete` avec `{ paroisseId?, cguVersion, confidentialiteVersion }` (paroisse uniquement si setée à l'écran 2).
     - Endpoint :
       - Auth required (401 sinon).
       - Validation Zod stricte.
       - Met à jour `user.paroisse` (si fourni et non null) + `user.acceptedCguVersion` + `user.acceptedConfidentialiteVersion`.
       - Refuse si la version CGU/confidentialité fournie ≠ version courante de `LegalTexts` (anti-bypass).
       - Génère un audit log `AuditLogs` action=`onboarding.complete` avec les versions acceptées.
       - Réponse 200 `{ ok: true, redirectTo: safeNext }`.
       - Rate-limit **5 POST / 60 s / userId** (anti-spam).
     - Redirige vers `safeNext` (default `/`).
     - Marque `localStorage.welcomeShown=<userId>` (consommé par story 7.1 home toast).
   - **Pas de Skip à l'écran 4** : on ne peut pas utiliser l'app sans accepter CGU/conf.

8. **AC-8 — Skip global** :
   - Bouton "Passer" dans le header :
     - Visible **uniquement** sur écrans 1, 2 et 3.
     - **Caché** sur écran 4 (cf. AC-7).
     - Au clic :
       - Marque `localStorage.onboardingSkipped=<userId>`.
       - Redirige vers `safeNext`.
       - **N'enregistre rien en DB** (pas d'audit log, pas de mise à jour partielle).
   - Si l'utilisateur skip, à la **prochaine connexion** ou ouverture, `needsOnboarding()` revient `true` → il revoit l'onboarding **sauf** si la condition centrale est que les 3 sont vrais. Ainsi : si skip à écran 1, paroisse reste null, CGU non acceptés → ré-onboarding à la prochaine navigation vers `/`.
   - **Sauf** la home (qui montre le sélecteur de paroisse et un banner "Continue ton onboarding"), toutes les autres pages **redirige vers `/onboarding?next=<currentPath>`** si l'utilisateur n'a pas accepté les CGU. Implementation : middleware `middleware.ts` (déjà présent) → ajouter règle "if connected user without CGU accepted → redirect onboarding except for /onboarding, /connexion, /legal/*, /api/*, /admin".
   - **Pas de boucle infinie** : tests dédiés.

9. **AC-9 — Composant central `<OnboardingFlow>`** :
   - Fichier : `components/onboarding/onboarding-flow.tsx` (client).
   - Props :
     ```ts
     interface OnboardingFlowProps {
       paroisses: { slug: string; nom: string; couleur: string | null; adresse: string | null }[]
       initialStep: 1 | 2 | 3 | 4   // selon needsOnboarding().missingSteps
       cguVersion: string
       confidentialiteVersion: string
       next: string
     }
     ```
   - State machine simple (`useReducer`) :
     - `step: 1 | 2 | 3 | 4`
     - `data: { paroisse: number | null; notifPermission: 'pending'|'granted'|'denied'|'unsupported'|'skipped'; cguChecked: boolean; confChecked: boolean }`
   - Navigation : `next()`, `prev()`, `skipAll()`, `complete()`.
   - Animations slide via Framer Motion — **NON** (overkill, ajoute ~ 40 kB). Utiliser CSS `translateX` + `transition`.
   - Sous-composants :
     - `<OnboardingStepValeur>` (server-renderable mais utilisé en client tree).
     - `<OnboardingStepParoisse>` (client).
     - `<OnboardingStepNotifs>` (client, hooks d'API permissions).
     - `<OnboardingStepLegal>` (client).
   - Indicateur progression : 4 dots, dot actif `--accent-paroisse` ou `--color-primary`, dots restants `--color-text-primary/15`.

10. **AC-10 — A11y AAA** :
    - Chaque écran = `role="group"` `aria-labelledby="onboarding-step-<n>-heading"`.
    - `<h1>` unique : `« Onboarding — étape <n>/4 : <titre> »` (déclaratif). Le titre visible peut être plus marketing ; le `aria-label` du `<main>` reste précis.
    - Bouton "Passer" : `aria-label="Passer cette étape et continuer plus tard"`.
    - Bouton "Suivant" : `aria-describedby="step-<n>-description"`.
    - Indicateur progression : `<nav aria-label="Progression onboarding">` + 4 `<button aria-current>` (mais **non cliquables** dans cette story — purement visuels, pas de navigation arbitraire vers une étape déjà passée).
    - Checkboxes CGU : `<label>` cliquables, focus visible, `aria-required="true"`.
    - Transitions slide ne piègent pas le focus : après `next()`, focus est placé sur le `<h2>` du nouvel écran (`autoFocus` controllé via `useEffect` + `tabIndex={-1}`).
    - Test axe AAA : 0 violation sur chacun des 4 écrans.
    - Test navigation clavier : Tab dans l'ordre, Shift+Tab inverse, Enter sur "Suivant" avance, Esc ne fait rien (pour ne pas perdre le state par accident).
    - Test lecteur d'écran : l'écran "Notifications" doit lire clairement les instructions iOS si applicable.

11. **AC-11 — Tests** :
    - **Unit** `lib/onboarding/needs-onboarding.test.ts` :
      - All null → 3 steps missing.
      - Paroisse set, CGU pas accepté → step cgu, conf missing.
      - Tout accepté → needed=false.
      - Bump CGU (v1 → v2) → step legal only.
    - **Unit** `components/onboarding/onboarding-flow-reducer.test.ts` :
      - Transitions next/prev/skip/complete.
      - Edge cases (skip puis revenir).
    - **API** `app/api/onboarding/complete/route.test.ts` :
      - Sans auth → 401.
      - Version CGU obsolète → 422.
      - Paroisse invalide → 422.
      - Happy path → 200 + DB updated + audit log présent.
      - Rate-limit 6e tentative → 429.
    - **Integration** `tests/integration/onboarding-flow.test.ts` :
      - Nouveau user → arrive sur `/onboarding`.
      - Complète les 4 écrans → DB mise à jour, redirection.
      - Skip à étape 2 → DB intacte, next visite revient sur `/onboarding`.
      - Bump CGU → onboarding réduit à étape 4 seule.
    - **Playwright** `tests/e2e/onboarding.spec.ts` :
      - Login nouvel utilisateur → onboarding ouvert.
      - 4 écrans navigables (mobile + desktop).
      - Activer notifs (mock permissions API granted) → push subscribed.
      - Refuser notifs → message informatif + Suivant fonctionne.
      - Skip étape 1 → home, retour à `/` re-redirige `/onboarding` (parce que CGU non accepté).
      - axe AAA sur les 4 écrans.
      - prefers-reduced-motion : pas de slide animation.

12. **AC-12 — Performance** :
    - Page initial load mobile ≤ **1.4 s** (peu de JS, pas de feeds).
    - Bundle onboarding ≤ **18 kB gzip** (4 écrans + reducer + radio list + flow).
    - Aucun fetch réseau au montage hors `getCurrentUser` et `getAllParoisses` + `getLegalTexts` (déjà SSR).
    - Pas de waterfall fetch côté client.

13. **AC-13 — Documentation** :
    - `docs/architecture/onboarding.md` :
      - Schéma du flow + state machine.
      - Règles de complétion + bumps de version.
      - Comportement middleware redirect.
      - Comportement skip + retour.
      - iOS PWA strategy spécifique à l'étape 3.
    - ADR : « Pourquoi onboarding obligatoire pour CGU mais paroisse skippable » (justifier : RGPD vs UX).

## Tasks / Subtasks

- [ ] **Task 1 — Helpers + middleware** (AC #1, #8)
  - [ ] 1.1 `lib/onboarding/needs-onboarding.ts`.
  - [ ] 1.2 Tests unit.
  - [ ] 1.3 Étendre `middleware.ts` (règle CGU obligatoire pour pages app, exception list).
  - [ ] 1.4 Tests middleware (vitest).

- [ ] **Task 2 — Endpoint complete** (AC #7)
  - [ ] 2.1 `app/api/onboarding/complete/route.ts`.
  - [ ] 2.2 Zod schema.
  - [ ] 2.3 Audit log.
  - [ ] 2.4 Rate-limit.
  - [ ] 2.5 Tests.

- [ ] **Task 3 — Composant `<OnboardingFlow>`** (AC #3 à #9)
  - [ ] 3.1 `components/onboarding/onboarding-flow.tsx` (REWRITE — remplace stub story 1.17).
  - [ ] 3.2 Reducer + state machine.
  - [ ] 3.3 4 sous-composants étapes.
  - [ ] 3.4 Animation slide CSS + `prefers-reduced-motion`.
  - [ ] 3.5 Focus management.

- [ ] **Task 4 — Page `/onboarding`** (AC #2)
  - [ ] 4.1 Réécrire `app/(frontend)/onboarding/page.tsx`.
  - [ ] 4.2 SSR guard + redirection logic.
  - [ ] 4.3 Calcul `initialStep` selon missingSteps.

- [ ] **Task 5 — Détection iOS et instructions install** (AC #6)
  - [ ] 5.1 Réutiliser composant story 5.6 `<IosInstallInstructions>` (variante mini).
  - [ ] 5.2 Détection user-agent SSR + capability Notification client.

- [ ] **Task 6 — Tests** (AC #11)
  - [ ] 6.1 Unit needs-onboarding.
  - [ ] 6.2 Unit reducer.
  - [ ] 6.3 API complete (5 cas).
  - [ ] 6.4 Integration flow.
  - [ ] 6.5 Playwright 7 cas + axe.

- [ ] **Task 7 — Documentation** (AC #13)
  - [ ] 7.1 `docs/architecture/onboarding.md`.
  - [ ] 7.2 ADR.

## Dev Notes

### Pourquoi réécrire complètement le stub 1.17 ?

La story 1.17 a livré un OnboardingFlow basique. Cette story 7.3 demande une UX plus mature : 4 écrans dédiés (la 1.17 fusionnait paroisse + CGU), gestion notifs, détection iOS, skip global, middleware. La réécriture est plus claire qu'une succession de patchs.

### Middleware redirect : attention au /admin

Le middleware doit autoriser `/admin/*` (Payload) sans redirect onboarding, sinon les contributeurs Payload se retrouvent piégés. Liste blanche middleware :

```ts
const ONBOARDING_EXEMPT = [
  '/onboarding',
  '/connexion',
  '/auth',
  '/legal',
  '/api',
  '/admin',
  '/_next',
  '/icons',
  '/favicon.ico',
  '/manifest.json',
  '/sw.js',
  '/offline',
]
```

Test middleware : si user connecté sans CGU sur `/communaute` → redirect `/onboarding?next=/communaute`. Pareil sur `/parametres`.

### Notification permissions UX

`Notification.requestPermission()` est **persistante** par origin : si l'utilisateur a déjà répondu (granted ou denied) précédemment, ça ne réaffiche pas le popup natif. On doit lire `Notification.permission` au mount et adapter l'UI :
- `default` → bouton "Activer les notifications" (clic déclenche le prompt).
- `granted` → message "Notifications déjà activées ✓" + bouton Suivant.
- `denied` → message "Notifications bloquées. Active dans les paramètres du navigateur" + bouton Suivant.

### iOS detection robuste

```ts
const isIOS = /iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua)
const isStandalone = (navigator as any).standalone === true || matchMedia('(display-mode: standalone)').matches
```

Si `isIOS && !isStandalone` → instructions PWA. SSR : on ne peut pas connaître `isStandalone` (client-only) → on assume `false` côté SSR puis on rectifie côté client après mount (avec un placeholder très court pour éviter flash).

### Anti-rollback CGU version

L'endpoint refuse strictement `cguVersion !== legal.cguVersion`. Cela évite qu'un client malicieux POST une vieille version pour bypass. Test dédié.

### Pièges à éviter

- ❌ Ne **PAS** stocker `onboardingSkipped` en DB (juste localStorage). C'est un état UX, pas une vérité métier.
- ❌ Ne **PAS** bloquer l'écran 4 si l'utilisateur n'a pas répondu aux notifs — c'est opt-in.
- ❌ Ne **PAS** ouvrir le CGU dans une modale embed dans l'onboarding (nouvelle fenêtre/onglet : `target="_blank"` rel="noopener noreferrer").
- ❌ Ne **PAS** accepter le bouton "Terminer" sans les 2 checkboxes (anti-darkpattern + RGPD).
- ❌ Ne **PAS** créer un audit log pour chaque "next" — uniquement à la complétion finale.
- ⚠️ Le sélecteur de paroisse étape 2 doit respecter `prefers-reduced-motion` (pas d'animation hover).
- ⚠️ Le focus doit revenir sur le `<h2>` après une transition pour ne pas perdre les utilisateurs au clavier.

### Project Structure Notes

```
app/(frontend)/onboarding/page.tsx                 (RÉÉCRIT)
app/api/onboarding/complete/route.ts               (RÉÉCRIT — étendu)
components/onboarding/
  onboarding-flow.tsx                              (RÉÉCRIT)
  onboarding-flow-reducer.ts                       (nouveau, pur, testable)
  step-valeur.tsx                                  (nouveau)
  step-paroisse.tsx                                (nouveau)
  step-notifs.tsx                                  (nouveau, client)
  step-legal.tsx                                   (nouveau)
  parish-radio-list.tsx                            (nouveau)
  ios-install-mini.tsx                             (nouveau ou import depuis story 5.6)
  step-progress-dots.tsx                           (nouveau)
lib/onboarding/
  needs-onboarding.ts                              (nouveau)
middleware.ts                                      (étendu — règle CGU)
docs/architecture/onboarding.md                    (nouveau)
docs/decisions/ADR-031-onboarding-cgu-obligatoire.md
tests/unit/lib/onboarding/needs-onboarding.test.ts
tests/unit/components/onboarding/reducer.test.ts
tests/integration/api/onboarding-complete.test.ts
tests/integration/onboarding-flow.test.ts
tests/e2e/onboarding.spec.ts
```

### References

- [Source: app/(frontend)/onboarding/page.tsx] — stub story 1.17 à remplacer.
- [Source: components/onboarding/onboarding-flow.tsx] — version actuelle à réécrire.
- [Source: lib/payload/getLegalTexts.ts, getParoisses.ts] — fetchers.
- [Source: lib/auth/getCurrentUser.ts] — session.
- [Source: middleware.ts] — règles existantes (auth admin, etc.).
- [Source: Story 1.4, 1.5, 1.17].
- [Source: Story 5.1, 5.4, 5.6] — notifs et PWA iOS.
- [Source: design.md] — Aura, accent paroisse, tokens.
- [Source: CLAUDE.md].

### Library/Framework Requirements

- Aucune nouvelle dépendance.
- Pas de Framer Motion. Pas de React Spring.

### Testing Requirements

- Vitest + Testing Library.
- Playwright Chromium + Mobile Chrome + iPad Mobile Safari emulation.
- axe-playwright AAA.
- Coverage ≥ **88 %** sur `lib/onboarding/*`, `components/onboarding/*`, endpoint.

## Security Requirements

- **Anti-replay CGU** : endpoint refuse version obsolète.
- **Anti-CSRF** : Origin header vérifié.
- **Anti-IDOR** : opération sur `req.user.id` uniquement.
- **Rate-limit** : 5 POST / 60 s / user.
- **Anti-darkpattern** : checkboxes décochées par défaut, scroll requis pour atteindre bouton "Terminer" sur petits écrans (mais pas obligatoire).
- **Audit log** : entrée à chaque complétion (qui + IP anonymisée + UA tronqué + versions).
- **RGPD** : la liste exhaustive des données stockées et leur finalité est mentionnée dans la page Politique de Confidentialité (story 9.7).

## Performance Budget

- LCP ≤ **1.4 s** mobile.
- Bundle ≤ **18 kB gzip**.
- Page interactive ≤ **2 s** sur 4G.
- 0 layout shift entre les écrans (hauteur reservée).

## Observability Requirements

- Pino logs :
  - `onboarding.started` `{ userId, missingSteps }` (info).
  - `onboarding.step_advanced` `{ userId, fromStep, toStep }` (debug).
  - `onboarding.skipped` `{ userId, atStep }` (info).
  - `onboarding.completed` `{ userId, durationMs, paroisseId, notifPermission }` (info).
  - `onboarding.complete_failed` `{ userId, reason }` (warn).
- Plausible :
  - `Onboarding Started`.
  - `Onboarding Step Reached` `{ step: 1..4 }`.
  - `Onboarding Skipped` `{ atStep }`.
  - `Onboarding Completed` `{ paroisseChosen: boolean, notifsEnabled: boolean }`.
- Sentry capture 5xx endpoint.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] gitleaks 0 secret

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ 88 %
- [ ] 5 cas API + 4 cas integration + 7 cas Playwright
- [ ] Middleware test : redirect logique vérifiée + pas de boucle

**A11y**
- [ ] axe AAA 0 violation (4 écrans)
- [ ] Focus management vérifié (après next, focus sur h2)
- [ ] Lecteur d'écran : instructions iOS audibles si applicable
- [ ] prefers-reduced-motion : pas de slide

**Performance**
- [ ] LCP ≤ 1.4 s
- [ ] Bundle ≤ 18 kB gzip
- [ ] 0 layout shift

**Sécurité**
- [ ] CGU version verrouillée serveur
- [ ] Rate-limit fonctionnel
- [ ] Audit log présent
- [ ] Middleware ne crée pas de loop

**UX**
- [ ] Skip clair, non caché
- [ ] iOS instructions visibles et compréhensibles
- [ ] Notif denied n'est pas un dead-end

**Architecture**
- [ ] `docs/architecture/onboarding.md` complet
- [ ] ADR CGU obligatoire vs paroisse skippable

**Documentation**
- [ ] PR : capture des 4 écrans mobile + desktop + dark + light + iOS instructions (10 captures)
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [x] Fichiers créés / réécrits
- [x] Tests unit + integration scaffoldés
- [x] Documentation architecture + ADR

### File List
**Nouveaux :**
- `lib/onboarding/needs-onboarding.ts`
- `lib/onboarding/needs-onboarding.test.ts`
- `components/onboarding/onboarding-flow-reducer.ts`
- `components/onboarding/step-valeur.tsx`
- `components/onboarding/step-paroisse.tsx`
- `components/onboarding/step-notifs.tsx`
- `components/onboarding/step-legal.tsx`
- `components/onboarding/step-progress-dots.tsx`
- `components/onboarding/parish-radio-list.tsx`
- `components/onboarding/ios-install-mini.tsx`
- `tests/unit/components/onboarding/reducer.test.ts`
- `tests/integration/api/onboarding-complete.test.ts`
- `tests/integration/onboarding-flow.test.ts`
- `docs/architecture/onboarding.md`
- `docs/decisions/ADR-031-onboarding-cgu-obligatoire.md`

**Modifiés :**
- `middleware.ts` — ajout règle CGU redirect
- `app/api/onboarding/complete/route.ts` — réécriture complète (paroisseId optionnel, anti-bypass version, rate-limit, audit log, CSRF)
- `components/onboarding/onboarding-flow.tsx` — réécriture complète (4 étapes, reducer, skip, focus management)
- `app/(frontend)/onboarding/page.tsx` — intègre needsOnboarding + initialStep
- `_bmad-output/implementation-artifacts/sprint-status.yaml` — statut 7.3 → in-progress

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
