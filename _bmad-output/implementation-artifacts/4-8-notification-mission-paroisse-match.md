# Story 4-8 : Notification push "mission correspond à ta paroisse"

Status: backlog

## Story

En tant que **paroissien abonné aux notifications**, je veux recevoir une notification push quand une nouvelle mission de bénévolat est publiée dans ma paroisse, afin d'être informé au bon moment des besoins de ma communauté sans avoir à consulter l'application régulièrement.

## Acceptance Criteria

- **AC-1** Hook Payload `afterChange` sur la collection `Missions` (story 4-7) : déclenché uniquement lors de la **première publication** d'une mission (`statut: 'ouverte'` et `operation: 'update'` avec état précédent `statut !== 'ouverte'`). Ne pas déclencher à chaque update.

- **AC-2** Logique de ciblage des destinataires :
  - Récupérer depuis la collection `Utilisateurs` tous les utilisateurs dont :
    1. `paroisse` (paroisse principale) === paroisse de la mission OU `paroisses_contrib` contient la paroisse de la mission
    2. `notif_prefs.benevolat === true` (préférence notification bénévolat)
    3. `push_subscription` est non-null (abonné aux push)
  - Maximum 200 destinataires par notification (batch de 50 pour éviter les timeouts Cloudflare Workers)

- **AC-3** Appeler `enqueueNotification` depuis `lib/notifications/notification-queue.ts` avec :
  ```typescript
  {
    type: 'mission_nouvelle',
    title: '🤲 Nouvelle mission de bénévolat',
    body: `${mission.titre} — ${paroisseNom}`,
    url: `/communaute/benevolat/${mission.slug}`,
    data: { missionId: mission.id, categorie: mission.categoriemission },
    targetParoisseId: mission.paroisse,
    targetNotifPref: 'benevolat',
  }
  ```
  Le hook est **fire-and-forget** — ne jamais bloquer l'opération CMS.

- **AC-4** Créer `lib/notifications/push-missions.ts` helper qui :
  1. Reçoit le payload de notification
  2. Interroge la collection `Utilisateurs` (via Payload) pour les destinataires
  3. Batchise les envois par paquets de 50 via `Promise.allSettled`
  4. Appelle `lib/push/send-push.ts` (implémentation stub depuis stories 2.12 / 3.10) pour chaque abonné
  5. Loggue le nombre d'envois réussis / échoués
  6. En cas d'erreur réseau sur un abonné : continuer les autres (not fatal)

- **AC-5** Idempotence — utiliser un **champ Payload** `notifPushEnvoyee: boolean` (ajouté à la collection `Missions` dans cette story, valeur par défaut `false`, admin-only). Cette approche est préférable à KV car :
  - `getRequestContext()` (accès KV CF Workers) n'est **pas garanti** dans le contexte d'un hook Payload qui s'exécute dans la requête Next.js — son comportement varie selon l'environnement (dev Node.js vs CF Workers edge)
  - Le champ Payload est persistant, durable, et visible dans l'admin pour débogage
  - Pour éviter la boucle infinie (hook → update → hook...) : utiliser `req.context.skipNotificationHook = true` lors de la mise à jour interne. Au début du hook, retourner immédiatement si `req.context?.skipNotificationHook === true`.

- **AC-6** La notification push doit être compatible avec le manifest PWA (icône, badge, `vibrate: [100, 50, 100]`). Le payload push JSON doit inclure `{ title, body, icon: '/icons/192.png', badge: '/icons/badge-72.png', data: { url } }`.

- **AC-7** Tests :
  - `tests/unit/lib/notifications/push-missions.test.ts` : ciblage correct (paroisse match + notif pref), idempotence KV (2e appel → skip), batch 50, pas de throw si un abonné échoue
  - `tests/unit/hooks/mission-after-change.test.ts` : déclenchement sur statut `ouverte` uniquement, pas sur update sans changement de statut

## Tasks / Subtasks

- [ ] **Task 1 — Champ `notifPushEnvoyee` + Hook afterChange Missions (AC: #1, #3, #5)**
  - [ ] 1.1 Ajouter champ `notifPushEnvoyee: checkbox, defaultValue: false, admin: { readOnly: true }` dans `collections/Missions.ts` (story 4-7)
  - [ ] 1.2 Régénérer les types Payload : `pnpm payload:generate:types`
  - [ ] 1.3 Créer une migration Payload pour la nouvelle colonne : `pnpm payload:migrate:create --name missions_notif_field`
  - [ ] 1.4 Ajouter hook `afterChange` dans `collections/Missions.ts`
  - [ ] 1.5 Au début du hook : `if (req.context?.skipNotificationHook) return` (anti-boucle)
  - [ ] 1.6 Détecter première publication : `doc.statut === 'ouverte' && !doc.notifPushEnvoyee && previousDoc?.statut !== 'ouverte'`
  - [ ] 1.7 Fire-and-forget : mettre à jour `notifPushEnvoyee: true` via `req.payload.update` avec `context: { skipNotificationHook: true }`, puis appeler `pushMissionNotification`

- [ ] **Task 2 — Helper push missions (AC: #2, #4)**
  - [ ] 2.1 Créer `lib/notifications/push-missions.ts`
  - [ ] 2.2 Requête Utilisateurs avec filtres paroisse + notif_prefs.benevolat + push_subscription non-null
  - [ ] 2.3 Batch de 50 avec `Promise.allSettled`
  - [ ] 2.4 Appel `sendPush` (depuis `lib/push/send-push.ts`)
  - [ ] 2.5 Log résumé envois

- [ ] **Task 3 — Payload notification (AC: #6)**
  - [ ] 3.1 Définir le payload push JSON conforme PWA manifest
  - [ ] 3.2 Vérifier cohérence avec le format attendu par `sendPush`

- [ ] **Task 4 — Tests (AC: #7)**
  - [ ] 4.1 Créer `tests/unit/lib/notifications/push-missions.test.ts`
  - [ ] 4.2 Créer `tests/unit/hooks/mission-after-change.test.ts`

## Dev Notes

### Hook `afterChange` dans `collections/Missions.ts`

```typescript
// Pourquoi req.context et pas getRequestContext() ?
// getRequestContext() accède au contexte CF Workers, mais les hooks Payload
// s'exécutent dans le contexte de la requête Next.js — l'accès KV n'est pas
// garanti en dehors d'un CF Worker Edge Function. req.context est le mécanisme
// natif Payload pour passer des flags entre hooks et éviter les boucles infinies.
afterChange: [
  async ({ doc, previousDoc, operation, req }) => {
    // Anti-boucle : si cet update a été déclenché par notre propre hook, sortir
    if (req.context?.skipNotificationHook) return

    // Détecter la première publication :
    // - statut passe à 'ouverte' depuis un autre statut
    // - notifPushEnvoyee est encore false (idempotence via champ Payload)
    const isPremierPublication =
      doc.statut === 'ouverte' &&
      !doc.notifPushEnvoyee &&
      (operation === 'create' || previousDoc?.statut !== 'ouverte')

    if (!isPremierPublication) return

    void Promise.resolve()
      .then(async () => {
        // Marquer comme envoyé AVANT l'envoi (idempotence)
        // req.context.skipNotificationHook empêche le hook de se re-déclencher
        await req.payload.update({
          collection: 'missions',
          id: doc.id,
          data: { notifPushEnvoyee: true },
          context: { skipNotificationHook: true },
        })
        await pushMissionNotification(doc, req.payload)
      })
      .catch((err) => logger.error({ err, missionId: doc.id }, 'afterChange mission push failed'))
  },
],
```

### `lib/notifications/push-missions.ts`

```typescript
import type { BasePayload } from 'payload'
import type { Mission } from '@/payload-types'
import { sendPush } from '@/lib/push/send-push'
import { logger } from '@/lib/logger'

const PAROISSE_NOMS: Record<string, string> = {
  bethleem: 'Bethléem',
  'notre-dame-des-enfants': 'Notre-Dame des Enfants',
  caissargues: 'Caissargues',
  'saint-pierre': 'Saint-Pierre',
  'saint-cesaire': 'Saint-Césaire',
}

export async function pushMissionNotification(mission: Mission, payload: BasePayload) {
  const paroisseSlug = typeof mission.paroisse === 'object' ? mission.paroisse.slug : mission.paroisse
  const paroisseNom = PAROISSE_NOMS[paroisseSlug ?? ''] ?? 'votre paroisse'

  // Requête destinataires
  const { docs: utilisateurs } = await payload.find({
    collection: 'utilisateurs',
    where: {
      and: [
        {
          or: [
            { 'paroisse.slug': { equals: paroisseSlug } },
            { 'paroisses_contrib.slug': { in: [paroisseSlug] } },
          ],
        },
        { 'notif_prefs.benevolat': { equals: true } },
      ],
    },
    limit: 200,
    select: { push_subscription: true },
    depth: 0,
  })

  const withSubscription = utilisateurs.filter(u => u.push_subscription != null)
  logger.info({ missionId: mission.id, total: withSubscription.length }, 'push-mission: envoi démarré')

  // Batch de 50
  const BATCH_SIZE = 50
  let success = 0
  let failure = 0

  for (let i = 0; i < withSubscription.length; i += BATCH_SIZE) {
    const batch = withSubscription.slice(i, i + BATCH_SIZE)
    const results = await Promise.allSettled(
      batch.map(u =>
        sendPush(u.push_subscription!, {
          title: '🤲 Nouvelle mission de bénévolat',
          body: `${mission.titre} — ${paroisseNom}`,
          icon: '/icons/192.png',
          badge: '/icons/badge-72.png',
          vibrate: [100, 50, 100],
          data: { url: `/communaute/benevolat/${mission.slug}`, missionId: mission.id },
        }),
      ),
    )
    results.forEach(r => r.status === 'fulfilled' ? success++ : failure++)
  }

  logger.info({ missionId: mission.id, success, failure }, 'push-mission: envoi terminé')
}
```

### Idempotence — pourquoi un champ Payload et pas KV ?

Payload peut déclencher `afterChange` plusieurs fois en cas de retry ou de race condition. Deux options existaient :

**❌ Option rejetée : KV Cloudflare**
`getRequestContext()` n'est disponible que dans le runtime CF Workers Edge (via `@cloudflare/next-on-pages`). Les hooks Payload s'exécutent dans le contexte de la requête Next.js, qui peut tourner en Node.js (dev local, CI) où `getRequestContext()` throw ou retourne undefined. Cette approche crée un comportement différent entre dev et production — inacceptable.

**✅ Option retenue : champ `notifPushEnvoyee` Payload**
- Champ boolean persisté en base, toujours accessible via `req.payload`
- Visible dans l'admin CMS pour débogage
- `req.context.skipNotificationHook` est le mécanisme natif Payload pour éviter les boucles infinies entre hooks
- Fonctionne identiquement en dev Node.js et en production CF Workers

### Pièges à éviter

- ❌ Ne **PAS** déclencher sur `operation === 'create'` seul — les missions peuvent être créées en `draft` puis publiées ensuite
- ❌ Ne **PAS** utiliser `getRequestContext()` dans un hook Payload pour accéder à KV — KV n'est accessible que dans un CF Workers Edge Function, pas dans le contexte de requête Next.js. Utiliser le champ `notifPushEnvoyee` + `req.context` (pattern natif Payload)
- ❌ Ne **PAS** omettre `if (req.context?.skipNotificationHook) return` — sans ce guard, la mise à jour de `notifPushEnvoyee` re-déclenche le hook à l'infini
- ❌ Ne **PAS** attendre la résolution du push dans le hook CMS — fire-and-forget obligatoire
- ❌ Ne **PAS** bloquer si un abonné push échoue (`Promise.allSettled` pas `Promise.all`)
- ⚠️ `req.payload` est disponible dans le hook `afterChange` — ne pas appeler `getPayload()` pour éviter un double init
- ⚠️ Ne pas oublier de créer la migration Payload pour le nouveau champ `notifPushEnvoyee` et de l'appliquer

### Project Structure Notes

```
lib/notifications/
  push-missions.ts                      (nouveau)
collections/Missions.ts                  (modifié — ajout afterChange hook)
tests/unit/lib/notifications/
  push-missions.test.ts                  (nouveau)
tests/unit/hooks/
  mission-after-change.test.ts           (nouveau)
```

### References

- [Source: lib/notifications/notification-queue.ts — enqueueNotification]
- [Source: lib/push/send-push.ts — sendPush (stub ou implémentation story 3.10)]
- [Source: _bmad-output/implementation-artifacts/3-10-push-notification-new-homelie.md — pattern push fire-and-forget]
- [Source: _bmad-output/implementation-artifacts/4-7-missions-benevolat-collection-board.md]

### Library/Framework Requirements

- `@cloudflare/next-on-pages` : `getRequestContext` pour accès KV
- `lib/push/send-push.ts` (implémentation existante ou stub avec TODO)

### Testing Requirements

- **Unit Vitest** (mocks Payload + KV + sendPush) :
  1. Ciblage : utilisateur paroisse match + benevolat pref → inclus
  2. Ciblage : utilisateur paroisse différente → exclu
  3. Ciblage : notif_prefs.benevolat=false → exclu
  4. Ciblage : push_subscription=null → exclu
  5. Idempotence : flag KV existant → `sendPush` non appelé
  6. Idempotence : flag KV absent → `sendPush` appelé + flag écrit
  7. Batch : 120 abonnés → 3 batches de 50, 50, 20
  8. Un abonné en erreur → les autres reçoivent quand même
  - **Unit hook** :
  9. `statut: 'ouverte'`, `previousDoc.statut: 'draft'` → notification déclenchée
  10. `statut: 'ouverte'`, `previousDoc.statut: 'ouverte'` (update titre) → NON déclenchée

## Security Requirements

- Aucune donnée personnelle dans le payload push (pas de nom, pas d'email).
- Le ciblage utilise des données internes Payload — pas d'exposition externe.
- Flag KV : clé déterministe `mission_notif_sent:<uuid>` — pas d'injection possible.
- Logs : logguer seulement le nombre d'envois, pas les subscriptions ou emails.

## Performance Budget

- Requête Payload destinataires (200 max) : < 100 ms avec index sur `paroisse`
- Batch 50 pushes `Promise.allSettled` : < 2 s sur connexion normale (fire-and-forget, non bloquant)
- KV read/write : < 5 ms each
- Charge totale hook (hors fire-and-forget) : < 10 ms

## Observability Requirements

- Log Pino `info` : `{ op: 'push.mission', missionId, paroisseSlug, nbDestinataires, nbSuccess, nbFailure }`
- Log Pino `warn` : si `nbFailure > nbSuccess` (problème systemique push)
- Log Pino `info` : skip idempotence si flag KV trouvé

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Idempotence via champ Payload (pas KV).**
- [ ] Champ `notifPushEnvoyee` ajouté à la collection `Missions`
- [ ] `req.context.skipNotificationHook` guard en tête de hook (anti-boucle)
- [ ] Pas de `getRequestContext()` dans le hook
- [ ] Migration `missions_notif_field` créée, commitée, appliquée

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert (≥ 10 cas unitaires)
- [ ] Idempotence KV vérifiée (2e déclenchement → skip)
- [ ] Batch 50 vérifié
- [ ] Hook non déclenché sur update sans changement de statut

**Fire-and-forget**
- [ ] Le hook `afterChange` ne bloque pas la résolution Payload (< 5 ms synchrone)

**Documentation**
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

_À remplir par l'agent_

### Debug Log References

_À remplir par l'agent_

### Completion Notes List

- [ ] Fichiers commités : oui / non _(Accord 6 — OBLIGATOIRE)_

### File List

**Nouveaux fichiers :**
_À remplir par l'agent_

**Fichiers modifiés :**
_À remplir par l'agent_

### Review Findings

_À remplir lors de la revue_

## Change Log

- 2026-05-09 : Story créée pour Epic 4.
