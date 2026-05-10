# Story 5.6 : Détection iOS non-installé + prompt installation persistant + opt-in email digest

Status: backlog

## Story

En tant qu'**utilisateur iPhone/iPad qui ouvre la PWA depuis Safari**,
je veux **être informé poliment que les notifications push ne sont disponibles qu'en installant l'app sur mon écran d'accueil, et qu'en attendant je peux activer un digest email hebdomadaire pour ne rien rater**,
afin de **comprendre la limitation iOS et avoir une alternative immédiatement utilisable**.

Cette story complète la story 5.1 (subscription) et 5.5 (digest) en gérant l'edge-case **iOS non-PWA** et le double opt-in du digest.

## Acceptance Criteria

1. **AC-1 — Détection plateforme/contexte** :
   - Helper `lib/push/platform-detection.ts` (ssr-safe : retourne `null` côté serveur) :
     ```ts
     interface PlatformInfo {
       isIos: boolean
       isAndroid: boolean
       isStandalone: boolean       // PWA installée
       isInAppBrowser: boolean     // Facebook IAB / Instagram / TikTok
       supportsPush: boolean       // PushManager + serviceWorker + Notification
       supportsPushAfterInstall: boolean  // iOS 16.4+ Safari, ou Chromium quel que soit
       browser: 'safari' | 'chrome' | 'firefox' | 'edge' | 'samsung' | 'other'
       iosVersion: number | null
     }
     export function detectPlatform(): PlatformInfo | null
     ```
   - Détection robuste user-agent + feature detection :
     - iOS : regex `/iPad|iPhone|iPod/`. iOS 13+ iPad : aussi `/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1`.
     - Standalone : `matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone`.
     - In-app browser : regex `/(FBAN|FBAV|Instagram|TikTok|Line)/i` sur user-agent.
     - iOS version : extraction `/OS (\d+)_/`.

2. **AC-2 — Composant `<IosInstallPrompt />`** :
   - Affichage conditionnel : `isIos && !isStandalone && !isInAppBrowser`.
   - Forme : **bandeau bottom non-modal** au-dessus de la navbar Liquid Glass (sticky), prend ~80 px de hauteur, avec :
     - Icône PWA + texte « Pour recevoir les notifications, installe l'app sur ton écran d'accueil ».
     - Bouton « Voir comment » → ouvre une dialog `<IosInstallTutorial>` avec captures GIF/SVG step-by-step (Partager → Sur l'écran d'accueil).
     - Bouton secondaire « Je préfère le digest email » → ouvre `<DigestOptInDialog>`.
     - Croix « ✕ » (fermer) qui pose un cookie `iosInstallPromptDismissedAt` (durée 14 j) — à expiration le prompt revient.
   - Réapparition forcée si :
     - L'utilisateur visite ≥ 5 fois en 14 j sans dismiss valide.
     - Une nouvelle annonce importante (super-admin a coché « important ») — TODO : signal côté serveur (placeholder pour future story).
   - Conformité a11y : `role="region"`, `aria-label="Installer l'application"`, focus trap dans dialog, ESC ferme.
   - Le bandeau ne casse jamais la navbar webgl (positionnement fixed, n'est pas dans le tree de la navbar).

3. **AC-3 — Tutorial `<IosInstallTutorial>`** :
   - Dialog accessible (Radix Dialog via shadcn).
   - 3 étapes illustrées (SVG inline statique pas de fetch) :
     1. « Touche le bouton Partager dans Safari » + icône.
     2. « Choisis "Sur l'écran d'accueil" » + capture.
     3. « Confirme — l'app apparaît sur ton écran ».
   - Vidéo MP4 de 8 s en option (autoplay muted loop, fallback image si autoplay bloqué).
   - Bouton « C'est fait, j'ai installé » → marque `iosInstalledByPrompt` cookie + analytics event.

4. **AC-4 — `<DigestOptInDialog>`** :
   - Dialog double opt-in :
     - Si user **non connecté** : mini-form `email + nom` (réutilise newsletter publique story 5.7 si déjà fait — sinon flux dédié).
     - Si user **connecté** : 1 click « Activer le digest » → POST `/api/preferences/notifications` (story 5.4) avec `{ digestEmail: { enabled: true } }` + `emailDigestOptIn: true`.
   - Confirmation visuelle après opt-in : « ✅ Tu recevras le digest chaque mercredi ».
   - Lien « Gérer les paramètres » → `/parametres/notifications`.

5. **AC-5 — Détection in-app browser (Facebook/Instagram)** :
   - Si `isInAppBrowser === true` → afficher un bandeau différent : « Tu utilises l'app Facebook/Instagram. Pour une meilleure expérience, ouvre dans Safari (icône … → Ouvrir dans Safari) ».
   - Pas d'install prompt dans ce contexte (c'est inutile depuis IAB).

6. **AC-6 — Persistance dismiss côté serveur** :
   - Cookie `iosInstallPromptDismissedAt` (14 j, httpOnly: false, sameSite=Lax — il faut que JS le lise).
   - Pour les users connectés : champ Payload `utilisateurs.iosInstallDismissedAt` (date) — synchronisé au dismiss côté serveur via `POST /api/install-prompt/dismiss`.
   - Au login, le serveur peut renvoyer le timestamp serveur le plus récent pour synchroniser le cookie.

7. **AC-7 — Suivi analytics** :
   - Plausible events :
     - `iOS Install Prompt Shown`
     - `iOS Install Prompt Dismissed`
     - `iOS Install Prompt Tutorial Opened`
     - `iOS Install Prompt Confirmed Installed`
     - `Digest Opt-in From iOS Prompt`
   - Permet de mesurer le taux de conversion (essentiel pour calibrer la stratégie d'install).

8. **AC-8 — Newsletter publique inline (non-connectés)** :
   - Si user non-connecté ouvre `<DigestOptInDialog>` → form simple `email + nom + paroisse principale`.
   - Soumission → POST `/api/newsletter/subscribe` (story 5.7).
   - Cohérence avec la collection `NewsletterSubscribers` introduite en story 5.7 (cette story 5.6 dépend de 5.7 sur ce point — documenter ou rendre l'opt-in connecté seulement pour la v1 si 5.7 pas encore livrée — cf. dev notes).

9. **AC-9 — Tests** :
   - **Unit** `lib/push/platform-detection.test.ts` :
     - Matrix UA strings : iPhone iOS 17 Safari, iPad Safari 13+, Chrome Android, Facebook IAB iOS, Instagram IAB.
     - 15+ cas.
   - **Unit** Composant rendering :
     - `<IosInstallPrompt>` rendu uniquement si conditions remplies.
     - Dismiss → cookie posé.
   - **Playwright** `tests/e2e/ios-install-prompt.spec.ts` :
     - Override `userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/...'` via Playwright `useragent` option.
     - Test : prompt visible.
     - Click dismiss → prompt invisible + cookie présent.
     - Click tutorial → dialog ouvert + ESC ferme.
     - Click digest opt-in → POST observé + confirmation visible.
     - Reload après dismiss → prompt invisible (cookie respecté).
   - **Playwright** WebKit (Safari réel) sur mobile viewport : pas de prompt en mode standalone.

10. **AC-10 — Documentation** :
    - `docs/architecture/ios-pwa-strategy.md` : pourquoi cette UX, statistiques iOS install, fallback digest.
    - ADR : pourquoi pas de prompt sur Android (car Android Chrome a son propre prompt natif via `beforeinstallprompt`).

## Tasks / Subtasks

- [ ] **Task 1 — Détection plateforme** (AC #1, #5)
  - [ ] 1.1 `lib/push/platform-detection.ts` (ssr-safe).
  - [ ] 1.2 Tests matrix UA.

- [ ] **Task 2 — Composant `<IosInstallPrompt>`** (AC #2, #6)
  - [ ] 2.1 `components/install/ios-install-prompt.tsx` (Client).
  - [ ] 2.2 Cookie persist + endpoint /api/install-prompt/dismiss.
  - [ ] 2.3 Champ `iosInstallDismissedAt` sur Utilisateurs + migration.
  - [ ] 2.4 A11y + responsive.

- [ ] **Task 3 — Tutorial dialog** (AC #3)
  - [ ] 3.1 `components/install/ios-install-tutorial.tsx`.
  - [ ] 3.2 SVGs étapes (3 illustrations).
  - [ ] 3.3 Vidéo loop optionnelle (asset public).

- [ ] **Task 4 — Digest opt-in dialog** (AC #4, #8)
  - [ ] 4.1 `components/install/digest-opt-in-dialog.tsx`.
  - [ ] 4.2 Branchement /api/preferences/notifications (connectés).
  - [ ] 4.3 Branchement /api/newsletter/subscribe (non-connectés — dépend story 5.7, fallback v1 : caché).

- [ ] **Task 5 — IAB bandeau alternatif** (AC #5)
  - [ ] 5.1 `components/install/in-app-browser-warning.tsx`.

- [ ] **Task 6 — Analytics** (AC #7)
  - [ ] 6.1 Wire Plausible events.

- [ ] **Task 7 — Tests** (AC #9)
  - [ ] 7.1 Unit detection (15+ UA cases).
  - [ ] 7.2 Unit composants.
  - [ ] 7.3 Playwright iOS UA override.
  - [ ] 7.4 Playwright WebKit standalone.

- [ ] **Task 8 — Documentation** (AC #10)

## Dev Notes

### Pourquoi pas Android `beforeinstallprompt` ici ?

- Android Chrome déclenche **automatiquement** un mini-prompt natif (« Add to Home Screen ») après quelques visites — pas besoin de doublonner.
- On peut intégrer `beforeinstallprompt` event listener pour offrir notre propre UI d'install Android dans une story future (story 7.x ou 9.x).
- Cette story se concentre sur **iOS**, où Apple n'expose **aucune API** — d'où la nécessité d'un tutorial manuel.

### Détection iPad iOS 13+

```ts
const isIpadOs13Plus = /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1
const isIos = /iPad|iPhone|iPod/.test(ua) || isIpadOs13Plus
```

### iOS 16.4+ Web Push

- Web Push iOS n'est dispo que **dans la PWA installée** (pas dans Safari).
- Notre prompt explique le « pourquoi installer » (notif push) → message clair, pas trompeur.

### Pièges à éviter

- ❌ Ne **PAS** afficher le prompt en mode standalone (la PWA est déjà installée).
- ❌ Ne **PAS** afficher en in-app browser (Facebook/Instagram) — l'install est impossible sans sortir.
- ❌ Ne **PAS** spammer : respecter le cooldown 14 j.
- ❌ Ne **PAS** baser sur user-agent uniquement (faux-positifs) — combiner avec feature detection (`matchMedia` standalone).
- ❌ Ne **PAS** rendre le prompt non-dismissable (UX cauchemar).
- ⚠️ Le bandeau doit avoir `z-index` au-dessus de la navbar mais ne pas masquer du contenu critique — `padding-bottom` adaptatif sur le `<main>` quand le bandeau est visible.
- ⚠️ Si user dismiss puis réinstalle plus tard, on doit détecter le standalone et masquer définitivement le prompt.

### Project Structure Notes

```
lib/push/platform-detection.ts                   (nouveau — ssr-safe)
components/install/
  ios-install-prompt.tsx                         (Client)
  ios-install-tutorial.tsx                       (Client + Dialog)
  digest-opt-in-dialog.tsx                       (Client + Dialog)
  in-app-browser-warning.tsx                     (Client)
public/install/
  step-1-share.svg
  step-2-add-home.svg
  step-3-confirm.svg
  ios-install.mp4                                (8 s loop optionnel)
app/api/install-prompt/dismiss/route.ts          (POST cookie + payload field)
collections/Utilisateurs.ts                       (modifié — iosInstallDismissedAt)
migrations/<ts>_users_install_dismissed.ts        (nouveau)
docs/architecture/ios-pwa-strategy.md             (nouveau)
tests/...
```

### References

- [Source: lib/push/use-push-subscription.ts (story 5.1) — détection unsupported]
- [Source: components/navbar/* (story 1.10)]
- [Source: design.md — Aura - Curation Flow]
- [Source: docs/pwa.md (existing)]
- [Apple Web Apps documentation iOS 16.4+]
- [Web App Manifest spec]

### Library/Framework Requirements

- shadcn/ui Dialog.
- Aucune nouvelle dépendance (UA parsing custom suffit pour ce cas — pas de `ua-parser-js` lourd).

### Testing Requirements

- Vitest unit (jsdom).
- Playwright Chromium avec UA override + WebKit pour validation Safari réelle.

## Security Requirements

- **Cookie** non-httpOnly (lu par JS) — accepté car non sensible (juste un timestamp dismiss).
- **CSRF** : POST /api/install-prompt/dismiss vérifie Origin.
- **Rate-limit** : 10 req / 60 s / userId (KV).
- **PII** : pas d'IP loggée pour ce flow.
- **CSP** : la vidéo MP4 servie depuis `/install/ios-install.mp4` (même origin, pas de CDN externe → pas de modif CSP).

## Performance Budget

- `<IosInstallPrompt>` impact bundle ≤ **6 kB gzipped**.
- Tutorial dialog (SVG inline) ≤ **8 kB gzipped** (lazy chargé via `dynamic()`).
- Vidéo MP4 ≤ **150 kB** (8 s, loop, optimisée H.264 baseline).
- Détection plateforme synchrone ≤ **1 ms**.
- Pas d'impact navbar fps (positionnement fixed, isolé en stacking context).

## Observability Requirements

- Plausible events listés AC-7.
- Log Pino `info` `install.prompt.shown` côté serveur (1 fois par session) : `{ userId?, isIos, iosVersion }`.
- Log Pino `info` `install.prompt.dismissed`.
- Log Pino `info` `install.confirmed_by_user` (auto-déclaratif, pas vérifié).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Bundle size respecté (mesuré PR)

**Tests**
- [ ] `pnpm test` 100 % vert
- [ ] 15+ cas UA matrix.
- [ ] Playwright iOS UA override : prompt visible, dismiss persistant.
- [ ] Playwright WebKit standalone : prompt invisible.

**A11y**
- [ ] Focus trap dialog vérifié.
- [ ] ESC ferme dialog.
- [ ] axe a11y AAA pass.
- [ ] Lecteur d'écran VoiceOver iOS testé manuellement (note dans PR).

**UX**
- [ ] Capture des 4 états (initial, tutorial, digest opt-in, dismissed) en PR.
- [ ] Cooldown 14 j vérifié.
- [ ] In-app browser : bandeau alternatif vérifié.

**Documentation**
- [ ] `docs/architecture/ios-pwa-strategy.md` complet.
- [ ] ADR Android skipped.

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités _(Accord 6)_

### File List
_À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
