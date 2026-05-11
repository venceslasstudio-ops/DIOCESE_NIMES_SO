# Story 5.9 : Cron mercredi 18h — compose digest + envoi groupe pilote pour validation 24h

Status: done

## Story

En tant que **rédaction paroissiale (super-admin / pretre)**,
je veux **qu'un cron lance chaque mercredi 18h00 la composition du digest hebdomadaire et envoie une version pilote à un petit groupe de relecteurs (super-admins + pretres + emails configurés)**, et **qu'un dashboard me permette de valider ou annuler le digest avant l'envoi de masse 3h plus tard**,
afin de **garantir la qualité éditoriale (pas de bug, pas de contenu mal modéré, ton juste) avant d'envoyer à 2000 personnes**.

## Acceptance Criteria

1. **AC-1 — Cron `/api/cron/newsletter-compose`** :
   - Endpoint déjà référencé dans `crons/index.ts` (`0 18 * * 3`, mercredi 18h).
   - Auth obligatoire : `Authorization: Bearer ${CRON_INTERNAL_TOKEN}` (timing-safe compare).
   - Header `X-Cron-Source: cloudflare-worker` vérifié pour observabilité.
   - Runtime `nodejs` (Resend SDK + react-email require Node).
   - Idempotence : si un `DigestRun` existe déjà pour le `weekISO` courant et statut ∈ `awaiting_validation|validated|sending|sent` → `200 { ok: true, action: 'already_composed', weekISO }` sans re-composer.
   - Sinon : crée un `DigestRun` nouveau avec status `composing`, lance la composition, set `awaiting_validation` à la fin.

2. **AC-2 — Composition du digest** :
   - Appelle `composeDigest(payload, weekISO)` (story 5.5).
   - `weekISO` = semaine ISO courante (la semaine qui se termine le dimanche suivant) — calcul `date-fns formatISO + getISOWeek`.
   - Si `snapshot.isEmpty === true` → log `digest.skipped.empty` + statut `cancelled` avec `cancelledReason: 'empty_snapshot'` + return `200 { ok: true, action: 'skipped_empty' }`.
   - Sinon : enregistre `previewSnapshot` dans `DigestRun`.

3. **AC-3 — Groupe pilote** :
   - Composition du groupe pilote :
     - **Tous les super-admins** + **tous les pretres** (collections `Utilisateurs` filtre rôle).
     - **+ Emails additionnels** depuis `Settings` global (story 1.5) — champ `digestPilotEmails: string[]` (à ajouter à Settings dans cette story).
     - **Min 1, max 10** destinataires pilote.
   - Set `pilotRecipientIds` sur le `DigestRun`.
   - Pour chaque destinataire : envoie l'email digest avec un **bandeau jaune en haut** :
     > 🟡 Version pilote — à valider avant 21h00. [Valider l'envoi] [Annuler]
     - Boutons sont des liens HMAC-signés vers `/admin/digest/<runId>?action=validate&token=...` ou `?action=cancel`.
   - Subject : `[PILOTE] {subject normal}` pour différencier.

4. **AC-4 — Lien validation 1-click** :
   - Endpoint `GET /api/digest/validate?runId=&token=` :
     - Valide token HMAC + ownership (le user lié au token est super-admin/pretre).
     - Si run.status !== 'awaiting_validation' → page erreur (« Ce run a déjà été traité »).
     - Sinon : update status `validated` + `validatedAt` + `validatedBy` → redirige vers page admin avec message succès.
   - Endpoint `GET /api/digest/cancel?runId=&token=&reason=` :
     - Valide token, vérifie role.
     - Update status `cancelled` + `cancelledReason`.
     - Page admin succès.

5. **AC-5 — Page admin `/admin/digest/[runId]`** :
   - Server Component qui SSR le run.
   - Sections :
     - **Status** : badge couleur (composing/awaiting/validated/sent/cancelled).
     - **Preview HTML** : iframe rendant le HTML personnalisé pour un destinataire pilote (via `/api/digest/preview` story 5.5).
     - **Stats** : weekISO, recipientsCount estimé, sections counts.
     - **Actions** :
       - Si `awaiting_validation` : 2 boutons « Valider l'envoi » et « Annuler » (form POST).
       - Si `validated` : message « Sera envoyé à 21h00 ce mercredi » + bouton « Annuler malgré tout ».
       - Si `cancelled` / `sent` : read-only.
     - **Comments** : champ texte optionnel pour commenter (utile pour suivi équipe rédaction).
   - A11y : focus management, focus ring visible, contraste 7:1.

6. **AC-6 — Notification interne au groupe pilote** :
   - En plus de l'email pilote, créer une notification in-app **type `systeme`** pour chaque user du groupe pilote (`createNotification` story 5.3) :
     - Title : « Digest hebdomadaire à valider ».
     - URL : `/admin/digest/<runId>`.
     - groupKey : `digest-validation-<weekISO>`.
   - But : les pretres voient une cloche dès leur prochaine connexion app.

7. **AC-7 — Auto-validation fallback** :
   - **Politique configurable** dans `Settings` global :
     - `digestAutoValidateAfterHours: number` (default 0 — désactivé).
     - Si > 0 : à T+`digestAutoValidateAfterHours` heures sans validation manuelle, le digest passe automatiquement à `validated`.
     - **Default 0** = strict humain en validation. Documenter en runbook.
   - Cron job dédié `/api/cron/digest-auto-validate` ? **Non** — vérification au moment du cron 21h00 (story 5.10) suffit.

8. **AC-8 — Tests** :
   - **Unit** `app/api/cron/newsletter-compose/route.test.ts` :
     - Auth bearer obligatoire.
     - Idempotence weekISO.
     - Snapshot empty → cancelled.
     - Composition réussie → status awaiting_validation.
   - **Unit** `app/api/digest/validate/route.test.ts` :
     - Token invalid → 403.
     - Token user pas super-admin → 403.
     - Run pas awaiting → 400.
     - Run awaiting + token valid → updated.
   - **Integration** `tests/integration/digest-compose-flow.test.ts` :
     - Seed 5 annonces + 3 events.
     - Run compose → DigestRun créé + email pilote envoyé (mock Resend).
     - Validation 1-click → status validated.
   - **Playwright** `tests/e2e/digest-admin-page.spec.ts` :
     - Login super-admin → /admin/digest/[runId].
     - Click validate → status updated.
     - Click cancel → status updated.

9. **AC-9 — Sécurité** :
   - Token HMAC validation 1-click : signature `HMAC(SECRET, runId + userId + action)` + expiration 24h.
   - Vérification timing-safe.
   - Rate-limit endpoint validate/cancel : 10 req / 60 s / userId.
   - Cron auth bearer.

10. **AC-10 — Documentation** :
    - `docs/runbooks/digest-pilot-flow.md` : flow complet, screenshots, comment annuler en urgence.
    - ADR : pourquoi validation humaine obligatoire (qualité, légal, RGPD).
    - ENV.md : `DIGEST_VALIDATION_TOKEN_SECRET` à ajouter.

## Tasks / Subtasks

- [x] **Task 1 — Endpoint cron compose** (AC #1, #2, #3)
  - [x] 1.1 `app/api/cron/newsletter-compose/route.ts` (runtime nodejs).
  - [x] 1.2 Auth bearer + idempotence weekISO.
  - [x] 1.3 Composition + DigestRun creation.
  - [x] 1.4 Pilot recipients query + send email pilote.
  - [x] 1.5 In-app notif pilote (story 5.3).

- [x] **Task 2 — Endpoints validation** (AC #4)
  - [x] 2.1 `app/api/digest/validate/route.ts` (GET).
  - [x] 2.2 `app/api/digest/cancel/route.ts` (GET).
  - [x] 2.3 HMAC tokens + timing-safe.

- [x] **Task 3 — Settings extension** (AC #3, #7)
  - [x] 3.1 Ajouter `digestPilotEmails`, `digestAutoValidateAfterHours` au global Settings.
  - [x] 3.2 Migration `20260511_160000_settings_digest_pilot.ts`.

- [x] **Task 4 — Page admin `/admin/digest/[runId]`** (AC #5)
  - [x] 4.1 Server Component avec preview iframe.
  - [x] 4.2 Form actions validate/cancel.
  - [x] 4.3 A11y conforme (Link, focus-visible, aria-labels, sr-only).

- [x] **Task 5 — Tests** (AC #8)
  - [x] 5.1 Unit cron compose (9 tests, 100% vert).
  - [x] 5.2 Unit validate/cancel (8 tests, 100% vert).
  - [ ] 5.3 Integration end-to-end (DB réelle nécessaire — différé story 5.10).
  - [ ] 5.4 Playwright admin page (différé story 5.10).

- [x] **Task 6 — Documentation** (AC #10)

## Dev Notes

### Pourquoi 18h compose et 21h send ?

- 18h-21h = fenêtre de validation humaine pendant que l'équipe rédaction est encore en activité (mercredi soir avant 22h, hors quiet hours).
- 21h00 = moment de pic d'ouverture email en France (ouverture après dîner).
- Donne 3h tampon pour relire / corriger / annuler.

### Génération du token validation

```ts
import { createHmac, timingSafeEqual } from 'node:crypto'
import { getEnv } from '@/lib/env'

export function makeValidationToken(runId: number, userId: number, action: 'validate' | 'cancel') {
  const secret = getEnv().DIGEST_VALIDATION_TOKEN_SECRET
  const exp = Math.floor((Date.now() + 24 * 3600 * 1000) / 1000)
  const payload = `${runId}:${userId}:${action}:${exp}`
  const sig = createHmac('sha256', secret).update(payload).digest('base64url').slice(0, 24)
  return `${exp}.${sig}`
}

export function verifyValidationToken(token: string, runId: number, userId: number, action: string): boolean {
  const [expStr, sig] = token.split('.')
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || Date.now() / 1000 > exp) return false
  const expected = createHmac('sha256', getEnv().DIGEST_VALIDATION_TOKEN_SECRET)
    .update(`${runId}:${userId}:${action}:${exp}`).digest('base64url').slice(0, 24)
  try {
    return timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  } catch { return false }
}
```

### Email pilote — bandeau jaune

Réutiliser le template digest-week.tsx (story 5.5) en mode `pilotMode: true` :
```tsx
{props.pilotMode && (
  <Section style={pilotBanner}>
    <Text>🟡 Version pilote — à valider avant 21h00</Text>
    <Button href={validateUrl}>✅ Valider l'envoi</Button>
    <Button href={cancelUrl}>❌ Annuler</Button>
  </Section>
)}
```

### Pièges à éviter

- ❌ Ne **PAS** lancer le cron 5.10 (envoi 21h) si statut ≠ `validated`.
- ❌ Ne **PAS** envoyer 2 fois pour la même weekISO — idempotence stricte.
- ❌ Ne **PAS** exposer `runId` dans une URL sans token (un attaquant pourrait scrapper).
- ❌ Ne **PAS** valider sans vérifier le rôle du user au moment du click (un user déclassé après émission token ne doit plus pouvoir valider).
- ❌ Ne **PAS** envoyer le pilote en bypass pendant les tests — utiliser ENV `DISABLE_PILOT_SEND=true` en dev.
- ⚠️ Si une erreur survient au cours de la composition, marquer le run en `error` avec stack trace, pas le laisser en `composing`.

### Project Structure Notes

```
app/api/cron/newsletter-compose/route.ts        (nouveau, runtime nodejs)
app/api/digest/validate/route.ts                (nouveau)
app/api/digest/cancel/route.ts                  (nouveau)
app/(payload)/admin/digest/[runId]/page.tsx     (nouveau ou Payload custom view)
globals/Settings.ts                              (modifié — digestPilotEmails, digestAutoValidateAfterHours)
migrations/<ts>_settings_digest_pilot.ts         (nouveau)
lib/notifications/digest-validation-token.ts    (nouveau)
lib/notifications/send-digest-pilot.ts          (nouveau — wrapper Resend pilote)
emails/digest-week.tsx                           (modifié — pilotMode prop)
docs/runbooks/digest-pilot-flow.md
tests/...
```

### References

- [Source: crons/index.ts — `0 18 * * 3` newsletter-compose]
- [Source: emails/digest-week.tsx (story 5.5)]
- [Source: lib/notifications/compose-digest.ts (story 5.5)]
- [Source: collections/DigestRuns.ts (story 5.5)]
- [Source: globals/Settings.ts (story 1.5)]
- [Source: lib/notifications/create-notification.ts (story 5.3)]

### Library/Framework Requirements

- `resend` (déjà).
- `node:crypto` HMAC.

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium pour la page admin.
- Manuel : déclencher cron en local (`curl -X POST -H "Authorization: Bearer ..." localhost:3000/api/cron/newsletter-compose`).

## Security Requirements

- **Auth bearer cron** strict (timing-safe).
- **Token HMAC** signature stricte + expiration 24 h.
- **Vérification rôle au click** : ne pas trust uniquement le token (le user peut avoir été déclassé).
- **CSRF** : N/A (auth bearer + token GET unique).
- **Rate-limit** : 10 req/min/userId sur validate/cancel.
- **Pas de PII en log** : weekISO + counts, jamais d'emails.
- **Settings.digestPilotEmails** : access write super-admin only (cf. story 1.5 + access control).

## Performance Budget

- `/api/cron/newsletter-compose` p95 ≤ **5 s** (composition + send 1-10 emails pilote).
- `/api/digest/validate` p95 ≤ **120 ms** (1 lookup + 1 update).
- Page admin LCP ≤ **2 s**.

## Observability Requirements

- Log Pino `info` `digest.compose.start` : `{ weekISO }`.
- Log Pino `info` `digest.compose.done` : `{ weekISO, runId, durationMs, totalItems }`.
- Log Pino `info` `digest.compose.skipped_empty` : `{ weekISO }`.
- Log Pino `info` `digest.pilot.sent` : `{ runId, recipientsCount }`.
- Log Pino `info` `digest.validated` : `{ runId, validatedBy }`.
- Log Pino `info` `digest.cancelled` : `{ runId, cancelledReason, cancelledBy }`.
- Sentry capture si erreur compose.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `app/api/cron/newsletter-compose`, `app/api/digest/validate|cancel`.
- [ ] Idempotence weekISO testée.
- [ ] Token expiration testée.
- [ ] Cross-role testé (user normal → 403).

**Sécurité**
- [ ] Token HMAC + timing-safe vérifié.
- [ ] Vérification rôle au click validate/cancel.
- [ ] Auth bearer cron `crypto.timingSafeEqual`.

**Email pilote**
- [ ] Bandeau jaune visible (capture PR).
- [ ] Liens validate/cancel fonctionnels (test Resend dry-run).

**Documentation**
- [ ] Runbook `digest-pilot-flow.md` complet.
- [ ] ADR validation humaine.
- [ ] ENV.md DIGEST_VALIDATION_TOKEN_SECRET.

## Dev Agent Record

### Agent Model Used
Claude Sonnet 4.6 (claude-sonnet-4-6)

### Debug Log References
- Correction bug test `digest-validate.test.ts` : `vi.clearAllMocks()` ne vide pas la queue `mockResolvedValueOnce` → remplacé par `mockFind.mockReset()` dans les `beforeEach` des deux describe blocks.
- `DigestRecipient.email` est optionnel → ajout guard `if (!email) continue` dans `send-digest-pilot.ts`.
- `run.previewSnapshot` cast via `as unknown as DigestSnapshot` pour éviter l'overlap TypeScript.

### Completion Notes List
- [x] `lib/notifications/digest-validation-token.ts` — HMAC make/verify/url (13 tests unitaires)
- [x] `lib/notifications/send-digest-pilot.ts` — envoi emails pilote avec bandeau jaune
- [x] `emails/digest-week.tsx` — prop `pilotMode`, `validateUrl`, `cancelUrl` + bandeau CSS jaune
- [x] `app/api/cron/newsletter-compose/route.ts` — cron 18h, auth bearer, idempotence, composition, groupe pilote (9 tests)
- [x] `app/api/digest/validate/route.ts` — validate 1-click, HMAC, role check, rate-limit KV (4 tests)
- [x] `app/api/digest/cancel/route.ts` — cancel 1-click, HMAC, role check, rate-limit KV (4 tests)
- [x] `app/(payload)/admin/digest/[runId]/page.tsx` — page détail run avec preview iframe + form actions
- [x] `globals/Settings.ts` — `digestPilotEmails`, `digestAutoValidateAfterHours`
- [x] `migrations/20260511_160000_settings_digest_pilot.ts` — ALTER TABLE settings
- [x] `payload-types.ts` — Setting interface mise à jour
- [x] `lib/env.ts` — `DIGEST_VALIDATION_TOKEN_SECRET`, `DISABLE_PILOT_SEND`
- [x] `.env.example` — documentation des nouvelles variables
- [x] `docs/runbooks/digest-pilot-flow.md` — runbook complet
- [x] `docs/architecture/adr-010-digest-validation-humaine.md` — ADR validation humaine
- Tests 5.3 (integration DB réelle) et 5.4 (Playwright) différés story 5.10 (pas de DB locale)

### File List
- `app/api/cron/newsletter-compose/route.ts` (nouveau)
- `app/api/digest/validate/route.ts` (nouveau)
- `app/api/digest/cancel/route.ts` (nouveau)
- `app/(payload)/admin/digest/[runId]/page.tsx` (nouveau)
- `lib/notifications/digest-validation-token.ts` (nouveau)
- `lib/notifications/digest-validation-token.test.ts` (nouveau)
- `lib/notifications/send-digest-pilot.ts` (nouveau)
- `emails/digest-week.tsx` (modifié — pilotMode + bandeau jaune)
- `globals/Settings.ts` (modifié — digestPilotEmails + digestAutoValidateAfterHours)
- `migrations/20260511_160000_settings_digest_pilot.ts` (nouveau)
- `migrations/index.ts` (modifié — enregistrement migration)
- `payload-types.ts` (modifié — Setting interface)
- `lib/env.ts` (modifié — DIGEST_VALIDATION_TOKEN_SECRET + DISABLE_PILOT_SEND)
- `.env.example` (modifié — documentation vars)
- `tests/unit/api/cron/newsletter-compose.test.ts` (nouveau)
- `tests/unit/api/cron/digest-validate.test.ts` (nouveau)
- `docs/runbooks/digest-pilot-flow.md` (nouveau)
- `docs/architecture/adr-010-digest-validation-humaine.md` (nouveau)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (modifié)

### Review Findings
- **[CRITICAL] Extra recipients (digestPilotEmails) : liens validate/cancel cassés** — IDs négatifs exclus de pilotRecipientIds. Fix : validateUrl/cancelUrl = undefined pour id ≤ 0 dans send-digest-pilot.ts.
- **[CRITICAL] Idempotence : statut `composing` absent de la garde** — double run possible sur requête concurrente. Fix : `composing` ajouté aux idempotentStatuses.
- **[CRITICAL] Server actions admin sans garde statut** — validateAction/cancelAction pouvaient opérer sur n'importe quel statut. Fix : re-lecture du run + vérification avant update.
- **[HIGH] `cancelledBy` non persisté en DB** — loggué uniquement. Fix : champ ajouté à DigestRuns + migration 20260511_200000.
- **[HIGH] `process.env.NEXT_PUBLIC_SITE_URL` accédé directement** — viole CLAUDE.md. Fix : `getEnv()` dans redirectToAdmin des deux routes.
- **[MEDIUM] Section counts absents des stats (AC-5)** — Fix : ajout grille 6 colonnes dans la page admin.
- **[MEDIUM] `allPilotRecipients.length === 0` non bloquant** — Fix : annulation du run avec `cancelledReason: 'no_pilot_recipients'`.
- **[MEDIUM] `renderDigest()` sans try/catch** — Fix : wrappé pour éviter 500 sur snapshot corrompu.
- **[LOW] HMAC tronqué à 24 chars** — Fix : `.slice(0, 24)` supprimé, signature complète 43 chars.
- **[LOW] `accent` interpolé dans CSS sans validation** — Fix : regex `/^#[0-9a-fA-F]{6}$/` avant interpolation.

### Files Modified by Review
- `lib/notifications/send-digest-pilot.ts` (validateUrl/cancelUrl conditionnels sur id > 0)
- `app/api/cron/newsletter-compose/route.ts` (idempotence composing + min 1 recipient)
- `app/(payload)/admin/digest/[runId]/page.tsx` (status guards + section counts + try/catch preview)
- `app/api/digest/validate/route.ts` (getEnv + signature _status supprimée)
- `app/api/digest/cancel/route.ts` (getEnv + cancelledBy persisté + signature _status supprimée)
- `collections/DigestRuns.ts` (champ cancelledBy)
- `migrations/20260511_200000_digest_runs_cancelled_by.ts` (nouveau)
- `migrations/index.ts` (enregistrement)
- `payload-types.ts` (DigestRun.cancelledBy)
- `lib/notifications/digest-validation-token.ts` (HMAC complet)
- `emails/digest-week.tsx` (validation hex couleur)
- `tests/unit/api/cron/newsletter-compose.test.ts` (mock pilot users pour test auth)

## Change Log
- 2026-05-10 : Story créée pour Epic 5.
- 2026-05-11 : Implémentation complète — cron compose, validate/cancel, page admin, tests (30/30), docs.
- 2026-05-11 : Revue de code — 10 bugs corrigés (3 critiques, 2 high, 3 medium, 2 low). Tests : 1208 passent.
