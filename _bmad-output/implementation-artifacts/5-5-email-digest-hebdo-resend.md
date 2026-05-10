# Story 5.5 : Email digest hebdomadaire Resend (composition + template + queue)

Status: backlog

## Story

En tant que **paroissien abonné au digest hebdomadaire**,
je veux **recevoir chaque mercredi soir un email beau, lisible, qui résume les annonces, événements, homélies, missions, intentions et items « Vie de la paroisse » de mes paroisses sur les 7 derniers jours et la semaine à venir**,
afin de **rester connecté à ma communauté sans avoir besoin d'ouvrir l'app, et avec une expérience email premium digne d'une marque pro**.

Cette story implémente la **composition** et le **template Resend** (le `digest-week.tsx` placeholder existe déjà). Le déclenchement cron + envoi sont stories 5.9/5.10.

## Acceptance Criteria

1. **AC-1 — Collection Payload `DigestRuns`** :
   - Track chaque run hebdomadaire :
     - `id`, `weekISO` (ex `2026-W19`, unique), `composedAt`, `validatedAt?`, `sentAt?`
     - `status` : select `'composing' | 'awaiting_validation' | 'validated' | 'sending' | 'sent' | 'cancelled' | 'error'`
     - `validatedBy` : relationship utilisateurs (super-admin/pretre)
     - `cancelledReason?` : text
     - `recipientsCount`, `errorCount`, `successCount`
     - `previewSnapshot` : json — la structure composée (annonces ids, evts ids…) pour rejouer si besoin
     - `pilotRecipientIds` : array de userIds (groupe pilote — story 5.9)
   - Index unique sur `weekISO`.
   - Access : `read` super-admin + pretre + moderateur ; `update` super-admin uniquement ; `delete` interdit.

2. **AC-2 — Composition `lib/notifications/compose-digest.ts`** :
   - `composeDigest(payload, weekISO): Promise<DigestSnapshot>`.
   - `DigestSnapshot` :
     ```ts
     {
       weekISO: string
       weekLabel: string  // "Semaine du 4 au 10 mai 2026"
       sections: {
         annoncesNouvelles: { paroisseSlug; items: AnnonceDigestItem[] }[]
         evenementsAVenir: { paroisseSlug; items: EvenementDigestItem[] }[]
         homeliesPubliees: HomelieDigestItem[]
         missionsOuvertes: MissionDigestItem[]
         intentionsRecentes: IntentionDigestItem[]
         vieParoisse: VieParoisseDigestItem[]
       }
     }
     ```
   - Plage temporelle :
     - Annonces publiées dans les 7 derniers jours.
     - Événements à venir entre `weekISO+1jour` et `weekISO+7jours` (couvre la semaine à venir).
     - Homélies publiées 7 derniers jours.
     - Missions ouvertes (non encore pleines).
     - Intentions modérées 7 derniers jours.
     - Vie paroisse 7 derniers jours.
   - Limites par section (anti-mailbomb) : max **8 annonces**, **6 événements**, **3 homélies**, **5 missions**, **5 intentions**, **3 vie paroisse**. Au-delà : « + 12 autres → voir l'app ».
   - Items pré-réduits à l'essentiel (titre, extrait 80 char, url absolue, image éventuelle).
   - Si **aucune section non vide** → retourne `{ ...snapshot, isEmpty: true }` — la story 5.9 décide d'envoyer ou skip selon politique (skip si vide).

3. **AC-3 — Template React Email `emails/digest-week.tsx`** :
   - Refactor du placeholder existant pour accepter `DigestSnapshot` + `recipient: { firstName: string; paroissePrincipaleSlug: string; unsubscribeToken: string }`.
   - Sections rendues dans l'ordre : Salutation → Vie paroisse → Annonces → Événements → Homélies → Missions → Intentions → Footer.
   - Couleur paroisse principale en accent.
   - Compatible **Outlook 365**, **Gmail**, **Apple Mail iOS/macOS**, **Yahoo**, **mode sombre Mail iOS** (test render via [react.email preview](https://react.email)).
   - Preview text (`<Preview>`) : « Cette semaine à {paroisseNom} — {totalCount} nouveautés ».
   - Limite poids HTML rendu : ≤ **102 kB** (au-delà Gmail clip).
   - Liens UTM : `?utm_source=digest&utm_medium=email&utm_campaign={weekISO}&utm_content={section}-{itemId}`.
   - Footer obligatoire :
     - Adresse postale paroisse (RGPD/CAN-SPAM).
     - Lien `Se désabonner` → `/api/digest/unsubscribe?token={unsubscribeToken}` (token HMAC signé, story 5.7 réutilisée).
     - Lien `Préférences notifications` → `/parametres/notifications`.
     - Mentions légales link.
   - Plain-text fallback auto-généré (React Email).

4. **AC-4 — Helper `lib/notifications/render-digest.ts`** :
   - `renderDigest(snapshot, recipient): { html: string; text: string; subject: string; preheader: string }`.
   - Subject ligne :
     - Si `recipient.paroissePrincipaleSlug` connu → « 🕊️ Cette semaine à {paroisseNom} ({totalNouveautés}) ».
     - Sinon → « 🕊️ Votre semaine à Nîmes Sud-Ouest ».
     - Limit 60 char.
   - Text fallback respecte la même hiérarchie que HTML.

5. **AC-5 — Filtrage destinataires `lib/notifications/digest-recipients.ts`** :
   - `getDigestRecipients(payload): Promise<DigestRecipient[]>`.
   - Filtres :
     - `emailDigestOptIn === true`
     - `archived !== true`
     - `email` valide (Zod email)
     - `notifPrefs.digestEmail.enabled === true` (cohérent story 5.4)
   - Pour chaque destinataire : enrichir avec son `paroisse` principale et la **liste des slugs paroisses suivies** (`paroisse` + `paroissesContrib` + `byParoisse[X].enabled === true`).
   - Limite stricte : **2000 destinataires max** par run (au-delà → log error + truncate, déclenche alerte). Justification : marges Resend free/pro tier + sécurité anti-bug.

6. **AC-6 — Personnalisation par destinataire** :
   - Le `DigestSnapshot` est composé une seule fois (global), mais le rendu est **personnalisé** par destinataire :
     - Filtre `byParoisse` du user → ne montre que les paroisses qu'il suit.
     - Si après filtre `isEmpty` pour ce user → **skip son email** (pas de mail vide).
   - Personnalisation `firstName` : `user.nom` split sur premier espace (best-effort).
   - Token désabonnement : HMAC SHA-256 (`HMAC(SECRET, userId + weekISO)`) → endpoint `/api/digest/unsubscribe` valide et applique.

7. **AC-7 — Endpoint `POST /api/digest/preview`** :
   - Auth super-admin/pretre uniquement.
   - Body : `{ weekISO?: string; recipientId?: number }` (default = semaine courante, current user).
   - Retourne `{ subject, preheader, html, text, recipientPreview }` — utilisé par la page admin pour preview avant validation.
   - Pas d'envoi réel.

8. **AC-8 — Page admin `/admin/digest`** (Payload custom view ou page Next standalone) :
   - Liste des `DigestRuns` (10 plus récents).
   - Pour le run en cours (status `awaiting_validation`) : preview iframe rendant le HTML, bouton « Valider l'envoi », bouton « Annuler ».
   - Pour les runs `sent` : stats (recipients, success, errors, opens/clicks via Resend webhook si dispo).
   - Authentification via session Payload.

9. **AC-9 — Tests** :
   - **Unit** `lib/notifications/compose-digest.test.ts` :
     - Plage temporelle 7j respectée.
     - Limites par section appliquées.
     - Empty snapshot.
     - Tri par date desc dans chaque section.
   - **Unit** `lib/notifications/render-digest.test.ts` :
     - Subject < 60 char.
     - Liens UTM bien construits.
     - Token HMAC bien généré.
     - HTML < 102 kB sur snapshot moyen (test avec fixture représentative).
     - Plain-text contient toutes les infos clés.
   - **Unit** `lib/notifications/digest-recipients.test.ts` :
     - Filtres optIn / archived / digestEmail.enabled.
     - Limite 2000.
   - **Snapshot** : `tests/unit/emails/digest-week.snapshot.test.tsx` — snapshot HTML stable pour fixture `goldenSnapshot`. Update via `--update-snapshots` explicite.
   - **Render visuel** : exécuter `react.email preview` en CI (script `pnpm email:check`) → vérifier qu'au moins le rendu n'erreur pas.
   - **Integration** `tests/integration/digest-flow.test.ts` :
     - Compose → preview → check structure.

10. **AC-10 — Documentation** :
    - `docs/architecture/email-digest.md` : flow complet, schéma DigestRuns, exemples HTML rendus en mode clair / sombre.
    - Runbook `docs/runbooks/digest-troubleshooting.md` : comment relancer un run échoué, où voir les logs Resend, comment annuler un run en cours.
    - ADR : pourquoi snapshot global + personnalisation render-time (vs snapshot par user).

## Tasks / Subtasks

- [ ] **Task 1 — Collection DigestRuns + migration** (AC #1)
  - [ ] 1.1 `collections/DigestRuns.ts`.
  - [ ] 1.2 Migration + types.
  - [ ] 1.3 Access control.

- [ ] **Task 2 — Composition** (AC #2)
  - [ ] 2.1 `lib/notifications/compose-digest.ts`.
  - [ ] 2.2 Helpers extraction par collection (Annonces / Evenements / Homelies / Missions / Intentions / VieParoisse).
  - [ ] 2.3 Limites par section.

- [ ] **Task 3 — Template React Email** (AC #3)
  - [ ] 3.1 Refactor `emails/digest-week.tsx`.
  - [ ] 3.2 Test render mode sombre Mail iOS.
  - [ ] 3.3 Plain-text fallback.
  - [ ] 3.4 Liens UTM + désabonnement HMAC.

- [ ] **Task 4 — Render helper** (AC #4)
  - [ ] 4.1 `lib/notifications/render-digest.ts`.
  - [ ] 4.2 Subject + preheader logic.

- [ ] **Task 5 — Recipients** (AC #5, #6)
  - [ ] 5.1 `lib/notifications/digest-recipients.ts`.
  - [ ] 5.2 Filtre prefs + limite 2000.
  - [ ] 5.3 Personnalisation par paroisses suivies.

- [ ] **Task 6 — Endpoints + admin view** (AC #7, #8)
  - [ ] 6.1 `app/api/digest/preview/route.ts`.
  - [ ] 6.2 Page admin `/admin/digest` (custom Payload view ou route Next).

- [ ] **Task 7 — Tests** (AC #9)
  - [ ] 7.1 Unit compose (5+ cas).
  - [ ] 7.2 Unit render (5+ cas).
  - [ ] 7.3 Unit recipients.
  - [ ] 7.4 Snapshot template.
  - [ ] 7.5 Integration flow.

- [ ] **Task 8 — Documentation** (AC #10)
  - [ ] 8.1 `docs/architecture/email-digest.md`.
  - [ ] 8.2 Runbook.
  - [ ] 8.3 ADR.

## Dev Notes

### Limites Gmail clip 102 kB

Au-delà, Gmail tronque le mail et affiche « [Message clipped] View entire message ». Stratégie :
- Inline CSS minimal (pas de framework comme Tailwind embarqué — utiliser styles inline).
- Images en `<img src="https://...">` (pas inline base64).
- Limites par section (AC-2) garantissent un budget HTML borné.
- Ajouter un test qui sérialise le HTML d'un snapshot moyen et asserte `Buffer.byteLength(html) < 102 * 1024`.

### HMAC token désabonnement

```ts
import { createHmac } from 'node:crypto'
function makeUnsubscribeToken(userId: number, weekISO: string) {
  const secret = getEnv().DIGEST_UNSUBSCRIBE_SECRET
  return createHmac('sha256', secret).update(`${userId}:${weekISO}`).digest('hex').slice(0, 24)
}
```
Endpoint `/api/digest/unsubscribe?token=&userId=` vérifie via `timingSafeEqual` puis applique `notifPrefs.digestEmail.enabled = false` + `emailDigestOptIn = false`.

Variable env `DIGEST_UNSUBSCRIBE_SECRET` à ajouter dans `lib/env.ts` + ENV.md.

### Pourquoi composer global et personnaliser render-time ?

- **1 query DB** pour 2000 destinataires (vs 2000 queries si par user).
- Cache hit côté Payload pour les ressources liées (paroisses, médias).
- Personnalisation = filtrage en mémoire (rapide, ≤ 1 ms par destinataire).
- ADR documente le tradeoff (mémoire snapshot ~50 kB max).

### Pièges à éviter

- ❌ Ne **PAS** stocker le HTML rendu en DB (trop gros, regenerable).
- ❌ Ne **PAS** envoyer un email vide (skip si filtre user → 0 sections).
- ❌ Ne **PAS** mettre des images base64 inline (Gmail clip).
- ❌ Ne **PAS** oublier le plain-text fallback (Gmail/Apple Mail évalue le score spam si absent).
- ❌ Ne **PAS** envoyer sans validation humaine (story 5.9/5.10 — flow `awaiting_validation`).
- ❌ Ne **PAS** dépasser 60 char le subject (Gmail mobile truncate).
- ⚠️ Test render mode sombre Mail iOS = inversion automatique des couleurs claires — tester explicitement.
- ⚠️ Resend free tier : 100 emails/jour, 3000/mois. Pour 2000 destinataires ponctuels → tier `pro` (cf. env `RESEND_PLAN`). Documenté dans runbook.

### Project Structure Notes

```
collections/DigestRuns.ts                      (nouveau)
migrations/<ts>_digest_runs_collection.ts      (nouveau)
lib/notifications/
  compose-digest.ts                            (nouveau)
  render-digest.ts                             (nouveau)
  digest-recipients.ts                         (nouveau)
  digest-extractors/                           (nouveau dossier)
    annonces.ts
    evenements.ts
    homelies.ts
    missions.ts
    intentions.ts
    vie-paroisse.ts
emails/digest-week.tsx                         (refactor majeur)
app/api/digest/preview/route.ts                (nouveau)
app/api/digest/unsubscribe/route.ts            (nouveau — token HMAC)
app/(payload)/admin/digest/page.tsx            (nouveau — Payload custom view)
docs/architecture/email-digest.md              (nouveau)
docs/runbooks/digest-troubleshooting.md        (nouveau)
tests/unit/lib/notifications/...
tests/unit/emails/digest-week.snapshot.test.tsx
tests/integration/digest-flow.test.ts
```

### References

- [Source: emails/digest-week.tsx (placeholder existant)]
- [Source: collections/Utilisateurs.ts — emailDigestOptIn, notifPrefs]
- [Source: collections/Annonces.ts (story 2.2)]
- [Source: collections/Evenements.ts (story 4.1)]
- [Source: collections/Homelies.ts (story 3.4)]
- [Source: collections/Missions.ts (story 4.7)]
- [Source: collections/IntentionsPriere.ts (story 3.7)]
- [Source: collections/VieParoisse.ts (story 2.10)]
- [Source: lib/env.ts — RESEND_API_KEY]
- [Source: docs/architecture/data-flow.md]
- [react.email docs]
- [Resend HTTP API + dark mode best practices]

### Library/Framework Requirements

- `@react-email/components` (déjà).
- `resend` (déjà).
- `date-fns` + `date-fns-tz`.
- `node:crypto` (HMAC).

### Testing Requirements

- Vitest unit : composition + render.
- Snapshot tests stables (no Date.now → injecter `clock` dans render).
- Integration : Payload local seed.
- Manuel : `pnpm email:dev` → ouvre preview React Email → check rendu.

## Security Requirements

- **Pas d'envoi sans validation humaine** (story 5.9 implémente le pilote ; story 5.10 le valide).
- **Token désabonnement HMAC** : signature stricte, secret env, vérification timing-safe.
- **PII** : pas d'email d'autres users dans le HTML d'un destinataire (vérifié — chaque mail est isolé).
- **CAN-SPAM / RGPD** : adresse postale + lien désabonnement obligatoires (vérifié dans test snapshot).
- **Rate-limit /api/digest/preview** : 30 req / 60 s / userId.
- **Pas de XSS** : le contenu Lexical/Markdown des annonces doit être **sanitizé** côté composition (text only ou HTML strict allowlist via `sanitize-html` cf. story 2.2).
- **Liens UTM** : ne pas exposer d'IDs critiques (utiliser slugs).

## Performance Budget

- `composeDigest` (200 items total tous types) p95 ≤ **800 ms**.
- `renderDigest` par destinataire p95 ≤ **30 ms**.
- HTML output ≤ **80 kB** (target, sous le clip Gmail 102 kB).
- 2000 renderings p95 ≤ **60 s** (boucle séquentielle ou Promise.all batch 100).
- Snapshot stocké dans DB ≤ **50 kB JSON**.

## Observability Requirements

- Log Pino `info` `digest.compose` : `{ weekISO, totalItems, byCategoryCounts }`.
- Log Pino `info` `digest.render` : `{ recipientId, htmlBytes, isEmpty }`.
- Log Pino `info` `digest.unsubscribe` : `{ userId, weekISO }`.
- Log Pino `warn` `digest.empty_snapshot` : `{ weekISO }`.
- Log Pino `error` `digest.compose.error` : `{ err, weekISO }`.
- Plausible event `Digest Unsubscribe` (anonyme).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `lib/notifications/compose-digest.ts`, `render-digest.ts`, `digest-recipients.ts`.
- [ ] Snapshot template stable.
- [ ] HTML byteLength ≤ 102 kB asserté sur fixture représentative.

**Email rendering**
- [ ] Preview React Email OK (`pnpm email:dev`).
- [ ] Test mode sombre iOS OK (capture).
- [ ] Plain-text non vide.

**Sécurité**
- [ ] Token unsubscribe HMAC + secret env.
- [ ] Pas de PII tierce dans un mail destinataire (test isolation).
- [ ] Adresse postale + lien désabonnement présents.

**Architecture**
- [ ] DigestRuns collection avec index unique weekISO.
- [ ] ADR snapshot global + render-time documenté.
- [ ] `docs/architecture/email-digest.md` complet.
- [ ] Runbook documenté.

**Documentation**
- [ ] PR : capture HTML rendu (clair + sombre).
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
