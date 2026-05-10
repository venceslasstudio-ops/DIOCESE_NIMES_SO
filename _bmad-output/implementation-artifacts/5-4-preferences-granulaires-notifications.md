# Story 5.4 : Préférences granulaires de notifications (par type, par paroisse, par canal)

Status: backlog

## Story

En tant qu'**utilisateur**,
je veux **paramétrer finement quelles notifications je reçois (par type d'événement, par paroisse, par canal push/email/in-app), avec des défauts raisonnables et un panneau d'options accessible**,
afin de **ne recevoir que ce qui m'intéresse vraiment, sans pollution ni opt-out brutal de tout**.

## Acceptance Criteria

1. **AC-1 — Schéma `notifPrefs` enrichi** :
   - Le champ `utilisateurs.notifPrefs` (json existant story 1.7) passe d'une structure plate à une structure structurée :
     ```ts
     interface NotifPrefs {
       version: 2  // bump pour migration
       byType: {
         annonces:    { push: boolean; email: boolean; inApp: boolean }
         homelies:    { push: boolean; email: boolean; inApp: boolean }
         evenements:  { push: boolean; email: boolean; inApp: boolean }
         missions:    { push: boolean; email: boolean; inApp: boolean }
         intentions:  { push: boolean; email: boolean; inApp: boolean }
         commentaires: { push: boolean; email: boolean; inApp: boolean }
         messages:    { push: boolean; email: boolean; inApp: boolean }
         vieParoisse: { push: boolean; email: boolean; inApp: boolean }
       }
       byParoisse: {
         [paroisseSlug: string]: { enabled: boolean }  // slug ∈ 5 paroisses
       }
       digestEmail: { enabled: boolean; weekday: 'wednesday' }  // wednesday only v1
       quietHours: { enabled: boolean; start: string /* "22:00" */; end: string /* "07:00" */; tz: string }
     }
     ```
   - Défauts à la création de compte (story 1.4 / 1.17 — bridge auth) :
     - `byType.*.push: true` sauf `commentaires.push: false` et `messages.push: true` (inverser : messages on, commentaires off — bruit moindre par défaut).
     - `byType.*.email: false` sauf `digestEmail.enabled: false` (double opt-in requis — story 5.6).
     - `byType.*.inApp: true` (toujours — c'est le filet de sécurité gratuit).
     - `byParoisse[principale].enabled: true`, autres paroisses `enabled: false`.
     - `quietHours.enabled: false` (défaut) ; si activé : 22:00 → 07:00 Europe/Paris.

2. **AC-2 — Migration v1 → v2** :
   - Hook Payload `beforeRead` sur `utilisateurs` qui détecte `notifPrefs.version !== 2` et re-shape à la volée (pas de migration DB destructive — le json reste flexible).
   - Documenté dans `lib/notifications/migrate-prefs.ts` avec tests.
   - Hook `beforeChange` valide la structure cible (Zod) et rejette si malformée.

3. **AC-3 — Endpoint `GET /api/preferences/notifications`** + `PATCH /api/preferences/notifications` :
   - Auth required.
   - GET retourne `NotifPrefs` du user courant (ré-shapée via migration auto si v1).
   - PATCH body Zod (deep partial accepté) : merge profond avec l'existant.
   - Validation :
     - `byParoisse` keys ⊂ slugs des 5 paroisses (sinon 422).
     - `quietHours.start/end` regex `^([01]\d|2[0-3]):[0-5]\d$`.
     - `tz` valide IANA (`Intl.supportedValuesOf('timeZone')` check).
   - Retourne le `NotifPrefs` final.
   - Rate-limit : `30 req / 60 s / userId` (les changements rapides pendant exploration UI).

4. **AC-4 — Helper côté serveur `lib/notifications/should-notify.ts`** :
   - Function pure utilisée par tous les hooks (story 5.8) avant d'envoyer une notif :
     ```ts
     shouldNotify(user: Utilisateur, ctx: {
       type: NotificationType
       channel: 'push' | 'email' | 'inApp'
       paroisseSlug?: string  // null si non lié à une paroisse
       at: Date  // pour quietHours
     }): boolean
     ```
   - Logique :
     1. Si `user.archived` → false.
     2. Si `byType[type][channel]` === false → false.
     3. Si `paroisseSlug` fourni ET `byParoisse[paroisseSlug]?.enabled` === false → false.
     4. Si `channel === 'push'` ET `quietHours.enabled` ET heure dans quiet → false (la notif est différée à `inApp` + email digest).
     5. Si `channel === 'email'` ET `byType[type].email === false` → false.
     6. Sinon → true.
   - Tests exhaustifs (matrice).

5. **AC-5 — Page `/parametres/notifications`** :
   - Server Component qui SSR le formulaire pré-rempli.
   - UI : Aura - Curation Flow, mobile-first, sectionné :
     - **Section « Par type d'événement »** : grille `Type` × `Push` `Email` `In-app` (8 lignes × 3 colonnes de switches).
     - **Section « Par paroisse »** : 5 toggles (avec couleur paroisse).
     - **Section « Email digest hebdomadaire »** : toggle + texte explicatif (« Reçois chaque mercredi à 21h le résumé de la semaine de tes paroisses »).
     - **Section « Heures silencieuses »** : toggle + 2 time pickers (start/end) + texte explicatif.
   - Form Client Component :
     - Save automatique avec debounce 600 ms (UX inspirée Linear / Notion).
     - Indicateur de sauvegarde discret (`Modifications enregistrées` aria-live).
     - En cas d'erreur 422 (validation) : message inline + revert local.
     - Optimistic update.
   - Bouton « Réinitialiser les paramètres » → confirme via dialog → applique défauts.
   - Lien vers `/parametres/notifications/avance` (V2) — pour la v1 cette page suffit.

6. **AC-6 — Composants accessibles** :
   - `<NotifPrefSwitch />` : toggle accessible utilisant `<Switch>` shadcn/ui — `role="switch"`, `aria-checked`, label associé via `<Label htmlFor>`.
   - Lecteur d'écran : « Notifications push pour les annonces, désactivé. Activer ? »
   - Navigation clavier : Tab parcourt les switches dans l'ordre logique, Enter/Space toggle, focus ring visible (token `--focus-ring`).
   - Aucun composant non-natif gardé pour les inputs critiques (date/time pickers natifs `<input type="time">` — fallback shadcn si trop laid après audit).
   - Conformité contraste 7:1 sur tous les textes.

7. **AC-7 — Tests** :
   - **Unit** `lib/notifications/should-notify.test.ts` :
     - Matrice complète : 8 types × 3 channels × 5 paroisses × quiet hours on/off.
     - Cas `archived` / `paroisseSlug` null / quiet hours overlap minuit (22:00 → 07:00).
     - 30+ assertions.
   - **Unit** `lib/notifications/migrate-prefs.test.ts` :
     - v1 (structure plate) → v2 reshape OK.
     - v2 reste v2 (idempotent).
     - Données malformées → fallback aux défauts + log warn.
   - **Unit** `app/api/preferences/notifications/route.test.ts` :
     - GET retourne v2.
     - PATCH valide / invalide.
     - Rate-limit.
     - Auth.
   - **Integration** : modifier prefs → vérifier `should-notify` reflète.
   - **Playwright** `tests/e2e/preferences-notifications.spec.ts` :
     - Toggle save automatique < 1 s.
     - Reload page → état persisté.
     - Quiet hours pickers fonctionnels.
     - axe-playwright a11y pass.

8. **AC-8 — Cohérence avec story 5.3 (Centre)** :
   - Si `byType[type].inApp === false` → la notif n'est **pas créée en DB** (pas de pollution silencieuse).
   - Le helper `should-notify` est appelé **avant** `createNotification` dans la story 5.8.

9. **AC-9 — Cohérence avec story 5.2 (Push send)** :
   - L'endpoint `/api/push/send` consulte `notifPrefs` lors du `resolveRecipients` :
     - Filtre push : `notifPrefs.byType[type].push === true`.
     - Filtre paroisse : `notifPrefs.byParoisse[paroisseSlug]?.enabled !== false`.
     - **Quiet hours** : si dans la fenêtre quiet → skip push, mais une notif in-app/email peut être créée.
   - Mise à jour de `lib/notifications/resolve-recipients.ts` (story 5.2) : prend un paramètre `respectQuietHours: boolean` (default true).

10. **AC-10 — Documentation** :
    - `docs/architecture/notification-preferences.md` : matrice channels × types, flow décisionnel.
    - ADR : pourquoi structure imbriquée (vs flat) — extensibilité, multi-paroisse, quiet hours.
    - ADR : pourquoi save automatique debounce vs bouton « Enregistrer » (UX moderne, mais documenter le tradeoff).

## Tasks / Subtasks

- [ ] **Task 1 — Schéma + migration prefs v2** (AC #1, #2)
  - [ ] 1.1 `lib/notifications/notif-prefs-schema.ts` (Zod + types).
  - [ ] 1.2 `lib/notifications/migrate-prefs.ts` (v1 → v2 reshape).
  - [ ] 1.3 Hooks `beforeRead` + `beforeChange` sur Utilisateurs.
  - [ ] 1.4 Mise à jour défauts à la création (story 1.4 bridge — vérifier hook auth).

- [ ] **Task 2 — Helper `should-notify`** (AC #4)
  - [ ] 2.1 `lib/notifications/should-notify.ts`.
  - [ ] 2.2 Tests matrice 30+ cas.

- [ ] **Task 3 — API `/api/preferences/notifications`** (AC #3)
  - [ ] 3.1 GET handler avec migration auto.
  - [ ] 3.2 PATCH handler avec validation Zod + merge profond.
  - [ ] 3.3 Rate-limit KV.

- [ ] **Task 4 — Page `/parametres/notifications`** (AC #5, #6)
  - [ ] 4.1 Server Component initial.
  - [ ] 4.2 Client Component formulaire avec debounce save 600 ms.
  - [ ] 4.3 Sections par type / paroisse / digest / quiet hours.
  - [ ] 4.4 Switches accessibles + time pickers.
  - [ ] 4.5 Optimistic update + erreur revert.
  - [ ] 4.6 Bouton reset défauts avec confirm.

- [ ] **Task 5 — Cohérence Epic 5** (AC #8, #9)
  - [ ] 5.1 Mise à jour `lib/notifications/resolve-recipients.ts` (story 5.2) pour appliquer `byType` + `byParoisse` + `quietHours`.
  - [ ] 5.2 Mise à jour story 5.8 / hooks (à venir) — documenté dans le contrat.

- [ ] **Task 6 — Tests** (AC #7)
  - [ ] 6.1 Unit should-notify (30+ cas).
  - [ ] 6.2 Unit migrate-prefs.
  - [ ] 6.3 Unit API.
  - [ ] 6.4 Integration.
  - [ ] 6.5 Playwright + axe.

- [ ] **Task 7 — Documentation** (AC #10)
  - [ ] 7.1 `docs/architecture/notification-preferences.md`.
  - [ ] 7.2 ADR structure imbriquée.
  - [ ] 7.3 ADR save automatique debounce.

## Dev Notes

### Migration v1 → v2 (zéro downtime)

L'idée : on **ne touche pas la DB** (le champ json reste). Au read, si `version !== 2` on shape avec les anciennes valeurs comme défaut :

```ts
// migrate-prefs.ts
function migratePrefsV1toV2(legacy: unknown): NotifPrefs {
  const l = (legacy ?? {}) as Record<string, unknown>
  return {
    version: 2,
    byType: {
      annonces:    { push: !!l.annonces,    email: false, inApp: true },
      homelies:    { push: !!l.homelies,    email: false, inApp: true },
      evenements:  { push: !!l.evenements,  email: false, inApp: true },
      missions:    { push: !!l.benevolat,   email: false, inApp: true },
      intentions:  { push: false,           email: false, inApp: true },
      commentaires:{ push: false,           email: false, inApp: true },
      messages:    { push: true,            email: false, inApp: true },
      vieParoisse: { push: !!l.communaute,  email: false, inApp: true },
    },
    byParoisse: {},  // sera enrichi à la prochaine update via le profil utilisateur
    digestEmail: { enabled: false, weekday: 'wednesday' },
    quietHours: { enabled: false, start: '22:00', end: '07:00', tz: 'Europe/Paris' },
  }
}
```

Le hook `beforeChange` persiste la version v2 lors du prochain save. **Pas de migration de masse** — le shape se fait progressivement par utilisateur actif.

### Quiet hours overlap minuit

```ts
function isInQuietHours(now: Date, start: string, end: string, tz: string): boolean {
  const localHours = formatInTimeZone(now, tz, 'HH:mm')
  if (start <= end) return localHours >= start && localHours < end
  // overlap minuit (ex: 22:00 → 07:00)
  return localHours >= start || localHours < end
}
```

Utiliser `date-fns-tz` (déjà dans le projet pour story 4.x).

### Pourquoi pas de bouton « Enregistrer » ?

UX moderne (Linear, Notion, Apple Settings) : auto-save discret est plus agréable. Le risque (perte si déconnexion) est mitigé par optimistic update + retry SWR. Si la communauté pousse pour un bouton, ajouter en V2.

### Pièges à éviter

- ❌ Ne **PAS** stocker `notifPrefs` dans Supabase Auth metadata — c'est dans Payload `utilisateurs` (single source of truth).
- ❌ Ne **PAS** envoyer push sans appeler `should-notify` (silencieux mais grosse pollution).
- ❌ Ne **PAS** ignorer `quietHours` côté push (respect absolu — c'est un engagement utilisateur explicite).
- ❌ Ne **PAS** rejeter PATCH partial (deep merge nécessaire — un user qui toggle un switch ne renvoie qu'un sous-arbre).
- ❌ Ne **PAS** utiliser `slugs` en dur (hard-code) côté client — fetch les paroisses dynamiquement (cohérence multi-paroisse).
- ⚠️ Pour le test matrice : utiliser `it.each(...)` pour 30+ cas paramétrés et garder le fichier lisible.

### Project Structure Notes

```
lib/notifications/
  notif-prefs-schema.ts        (nouveau — Zod + types)
  migrate-prefs.ts             (nouveau)
  should-notify.ts             (nouveau)
  resolve-recipients.ts        (modifié — applique prefs)
collections/Utilisateurs.ts    (modifié — hooks beforeRead/beforeChange + défauts v2)
app/api/preferences/notifications/route.ts  (nouveau)
app/(frontend)/parametres/notifications/
  page.tsx                                  (Server Component)
  notif-prefs-form.tsx                      (Client)
  type-section.tsx
  paroisses-section.tsx
  digest-section.tsx
  quiet-hours-section.tsx
components/ui/notif-pref-switch.tsx          (nouveau — wrapper a11y)
docs/architecture/notification-preferences.md
tests/...
```

### References

- [Source: collections/Utilisateurs.ts — notifPrefs json]
- [Source: lib/notifications/resolve-recipients.ts (story 5.2)]
- [Source: design.md — Aura - Curation Flow]
- [Source: components/ui/* (shadcn/ui)]
- [Linear UX — auto-save patterns]

### Library/Framework Requirements

- `date-fns-tz` (déjà présent stories 4.x).
- `zod` (déjà).
- shadcn/ui `Switch`, `Label`, `Dialog`.

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium (a11y prioritaire).

## Security Requirements

- **Access control** : un user ne modifie **que ses propres** prefs. Test cross-user obligatoire.
- **Validation Zod stricte** : structure exacte attendue, paroisseSlugs ⊂ allowlist 5 paroisses.
- **Rate-limit** PATCH 30 req / 60 s — protège contre spam mais permet le tweaking UI rapide.
- **CSRF** : Origin check.
- **Pas de PII en log** : ne logger que userId + diff keys (pas les valeurs sensibles si extension future).
- **Quiet hours TZ** : valider `Intl.supportedValuesOf('timeZone')` — empêche injection de TZ farfelu qui ferait planter `formatInTimeZone`.

## Performance Budget

- `GET /api/preferences/notifications` p95 ≤ **80 ms**.
- `PATCH /api/preferences/notifications` p95 ≤ **120 ms** (1 update Payload).
- Page `/parametres/notifications` LCP ≤ **1.6 s** mobile.
- Bundle page ≤ **22 kB gzip**.
- `should-notify` exécution ≤ **0.1 ms** (fonction pure, hot path).
- Migration v1→v2 reshape ≤ **0.5 ms** (au beforeRead).

## Observability Requirements

- Log Pino `info` `prefs.update` : `{ userId, changedKeys: string[] }` (pas les valeurs).
- Log Pino `warn` `prefs.invalid_payload` : `{ userId, issues }`.
- Log Pino `info` `prefs.migrated_v1_to_v2` : `{ userId }` (mesure d'adoption).
- Plausible event `Notif Preferences Saved` (anonyme).
- Sentry breadcrumb sur erreur PATCH.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **95 %** sur `lib/notifications/should-notify.ts`, `migrate-prefs.ts` (logique critique).
- [ ] Coverage ≥ 85 % page + form.
- [ ] Matrice should-notify 30+ cas explicites.
- [ ] Test cross-user (user A ne modifie pas user B).

**Migration**
- [ ] v1 → v2 idempotente.
- [ ] Aucune migration DB destructive.
- [ ] Hook `beforeRead` activé.

**Cohérence Epic 5**
- [ ] `resolve-recipients` (story 5.2) appelle `should-notify`.
- [ ] Documenté dans contrat hooks (story 5.8).

**A11y**
- [ ] axe a11y AAA pass.
- [ ] Navigation clavier vérifiée.
- [ ] aria-live « Modifications enregistrées » fonctionne.

**Performance**
- [ ] Bundle page ≤ 22 kB gzip.
- [ ] LCP ≤ 1.6 s.

**Documentation**
- [ ] PR : screenshots de la page (light + dark).
- [ ] ADRs documentés.
- [ ] Story : Completion Notes / File List / Change Log.

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités _(Accord 6)_

### File List
**Nouveaux :** _À remplir_
**Modifiés :** _À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
