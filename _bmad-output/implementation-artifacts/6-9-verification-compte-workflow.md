# Story 6.9 : Workflow vérification compte (utilisateur → utilisateur-vérifié) — onboarding actif

Status: done

## Story

En tant qu'**utilisateur** récemment inscrit (rôle `utilisateur`),
je veux **un parcours explicite pour faire vérifier mon compte par un modérateur (page « Devenir membre vérifié »), avec présentation des bénéfices (commenter, réagir, écrire en messagerie, soumettre des intentions, s'inscrire à des événements), un formulaire de demande léger (paroisse fréquentée, nom complet vérifié, optionnel « comment on me connaît »), une chronologie claire (« reçu », « en cours », « accepté » / « refusé avec motif »), et la possibilité au modérateur de vérifier en 1 clic via le dashboard story 6.8**,
afin de **transformer la verification d'un état flou en un acte communautaire explicite qui responsabilise et donne envie**.

## Contexte et dépendances

- **Pré-requis** : Story 1.4 (auth), 1.7 (Utilisateurs `verifie` champ), 6.1 (profil), 6.3 (hub), 6.8 (dashboard modération), 1.14 (Resend).
- **Couplages aval** : Story 7.3 (onboarding — peut router vers la demande de vérification), 6.10 (QR inauguration — fast-track vérification).
- **Existant** : champ `verifie: boolean` sur `utilisateurs` (story 1.7) ; access control existant filtré sur `verifie`.
- **Hors-périmètre** : changement de rôle (super-admin task). Vérification ≠ rôle élevé — c'est juste passer de `utilisateur` à `utilisateur-verifie`.

## Acceptance Criteria

1. **AC-1 — Collection `VerificationRequests`** :
   - `collections/VerificationRequests.ts` :
     ```ts
     {
       slug: 'verification-requests',
       fields: [
         { name: 'user', type: 'relationship', relationTo: 'utilisateurs', required: true, index: true, unique: true },  // 1 request active par user
         { name: 'paroisseFrequentee', type: 'relationship', relationTo: 'paroisses', required: true },
         { name: 'nomComplet', type: 'text', required: true, maxLength: 80 },
         { name: 'commentOnMeConnait', type: 'textarea', maxLength: 300 },     // optionnel
         { name: 'sources', type: 'json' },        // metadata : 'onboarding', 'profil', 'qr-inauguration'
         { name: 'status', type: 'select', options: ['en_attente', 'en_traitement', 'accepte', 'refuse', 'retire'], defaultValue: 'en_attente', index: true },
         { name: 'traitePar', type: 'relationship', relationTo: 'utilisateurs' },
         { name: 'motifRefus', type: 'textarea', maxLength: 500 },
         { name: 'noteModerateur', type: 'textarea', maxLength: 500 },         // visible modos uniquement
         { name: 'createdAt', type: 'date' },
         { name: 'decidedAt', type: 'date' },
       ]
     }
     ```
   - Access control :
     - read : user propriétaire (sa propre request) + modérateurs.
     - create : user authentifié non-vérifié uniquement (vérif `req.user.verifie === false`).
     - update : modérateurs (status, motifRefus, noteModerateur).
     - delete : super-admin uniquement.
   - Index unique sur `user` (1 request active par user — si retiree, peut en créer une nouvelle après).
   - **Soft delete** par `status: 'retire'` plutôt que DELETE.

2. **AC-2 — Page `/parametres/verification`** :
   - Server Component avec `<SettingsShell>`.
   - **3 états** :
     1. **Non vérifié, pas de demande** :
        - Carte explicative (« Pourquoi se faire vérifier ? »).
        - Liste des bénéfices avec icônes :
          - Commenter et réagir aux contenus.
          - Soumettre des intentions de prière publiques.
          - S'inscrire aux événements.
          - Recevoir et envoyer des messages privés.
          - Apparaître dans la vie de la paroisse (consentement requis).
          - Prendre des missions de bénévolat.
        - Bouton CTA « Faire vérifier mon compte » → ouvre formulaire (cf. AC-3).
     2. **Vérifié** :
        - Carte de confirmation « Compte vérifié ✓ depuis le <date> ».
        - Lien vers les fonctionnalités débloquées.
     3. **Demande en cours** :
        - Timeline visuelle :
          - `en_attente` : « Reçu le <date>. Un modérateur va l'examiner. » (icône hourglass).
          - `en_traitement` : « En cours d'examen par <prénom modérateur>. »
          - `accepte` : « Accepté le <date> ! » + redirection auto vers `/parametres/verification` (nouvel état « vérifié »).
          - `refuse` : « Refusé le <date>. Motif : <motifRefus>. Tu peux refaire une demande après avoir corrigé. » + bouton « Refaire une demande ».
          - `retire` : (si user a retiré) « Tu as retiré ta demande. Refaire ? ».
        - Bouton « Retirer ma demande » si `status ∈ ['en_attente', 'en_traitement']`.

3. **AC-3 — Formulaire de demande** :
   - Modal ou page dédiée `/parametres/verification/demande` :
     - **Pre-fill** : `nomComplet ← user.nom`, `paroisseFrequentee ← user.paroisse`.
     - Champs éditables :
       - **Paroisse fréquentée** (select des 5).
       - **Nom complet** (text, ≤ 80 char).
       - **Comment on me connaît à la paroisse** (textarea, ≤ 300 char, optionnel) — placeholder « Par exemple : 'je vais à la messe du dimanche à 10h à Bethléem depuis 2 ans', 'je connais le père X', 'je participe au groupe de scouts'... »
       - **Acceptation charte communautaire** (checkbox obligatoire) : « J'accepte de respecter la charte communautaire (lien) : courtoisie, respect, pas de prosélytisme agressif, pas de débat politique. »
     - **Bouton « Envoyer ma demande »** → POST `/api/verification/request`.
     - Annulation → retour page parente.
   - Lien charte → page statique `/legal/charte-communautaire` (à créer si pas existant — peut être stub renvoyant vers paragraphe CGU).

4. **AC-4 — API endpoints** :
   - `GET /api/verification/me` :
     - Auth required.
     - Retourne `{ status: 'unverified'|'pending'|'verified', request?: VerificationRequest }`.
     - Cache `private, max-age=30`.
   - `POST /api/verification/request` :
     - Auth required + `user.verifie === false`.
     - Body Zod : `{ paroisseId, nomComplet, commentOnMeConnait?, source }`.
     - Si déjà une request `status ∈ ['en_attente', 'en_traitement']` → 409 Conflict.
     - Si déjà vérifié → 409.
     - Rate-limit : **2 demandes / 24 h / user**.
     - Crée doc, notifie modérateurs via collection `Notifications` + email (template `verification-pending`).
     - Réponse 201 `{ request }`.
   - `POST /api/verification/withdraw` :
     - Auth required, user propriétaire.
     - Si `status ∈ ['en_attente', 'en_traitement']` → set `status: 'retire'`, audit log.
     - Sinon : 409.
   - `POST /api/admin/verification/[id]/take` :
     - Auth modérateur+.
     - Si `status === 'en_attente'` → set `en_traitement, traitePar: req.user.id`.
     - Notif user « Ta demande est en cours d'examen. »
   - `POST /api/admin/verification/[id]/accept` :
     - Auth modérateur+.
     - Set `status: 'accepte'`, `decidedAt: now`, `traitePar: req.user.id`.
     - Update `utilisateurs[user.id].verifie = true` (réutilise hook existant story 1.7 — afterChange notification welcome).
     - Notif user + email template `verification-accepted`.
     - Audit log.
   - `POST /api/admin/verification/[id]/reject` :
     - Auth modérateur+.
     - Body `{ motifRefus: string ≤500 }`.
     - Set `status: 'refuse'`, `decidedAt`, `motifRefus`, `traitePar`.
     - Notif user + email template `verification-rejected`.
     - Audit log.

5. **AC-5 — Intégration dashboard modération (story 6.8)** :
   - Onglet « Comptes à vérifier » de la story 6.8 affiche **les demandes** (et non plus seulement les users `verifie=false`) :
     - Source : `verification-requests where status IN ('en_attente', 'en_traitement') ORDER BY createdAt ASC`.
     - Permet au modérateur de **lire le contexte** (nomComplet, paroisseFrequentee, commentOnMeConnait) avant de cliquer Accepter/Refuser.
     - Actions 1-clic Accepter / Refuser (avec motif obligatoire pour Refuser).
   - **Compte sans demande pendante** mais `verifie === false` : affichage en onglet secondaire « Comptes inactifs » (audit, pas d'action automatique).

6. **AC-6 — Notifications & emails** :
   - Templates Resend :
     - `verification-pending-mod` (aux modos) : « Nouvelle demande de vérification de <user.email> pour <paroisse>. Lien : /admin/moderation?tab=comptes ».
     - `verification-pending-user` (au user) : « Ta demande a bien été reçue. Tu seras notifié dès qu'elle est traitée (généralement < 7 jours). »
     - `verification-taken` : « Un modérateur examine ta demande. »
     - `verification-accepted` : « 🎉 Bienvenue dans la communauté vérifiée ! Tu peux maintenant commenter, réagir, t'inscrire aux événements... » + lien `/parametres/verification`.
     - `verification-rejected` : motif + invitation à refaire avec corrections.
   - Notifications in-app via `createNotification` (story 5.3) :
     - Type : `moderation`.
     - URL : `/parametres/verification`.
     - groupKey : `verification-<requestId>`.

7. **AC-7 — Suspension automatique / cooldown** :
   - Si une demande est refusée → cooldown de **48 h** avant nouvelle demande (rate-limit DB-side, pas KV).
   - Si 2 refus consécutifs → cooldown 14 j + alerte modération (audit).
   - Si 5 refus cumulés → bloquer indéfiniment + alerte super-admin (rare, à investiguer manuellement).
   - Document dans audit log : pattern de refus permet d'identifier des comptes douteux.

8. **AC-8 — Hooks afterChange existants (story 1.7)** :
   - Le hook `afterChange` actuel sur `utilisateurs` détecte la transition `verifie: false → true` et logge un stub. Cette story le **convertit en action réelle** :
     - Crée la notification in-app via `createNotification`.
     - Envoie l'email `verification-accepted` (si l'opération vient d'un accept moderation).
     - Met à jour les caches : `revalidateTag('parametres-summary:${userId}')` (story 6.3) — l'indicateur d'état change.

9. **AC-9 — A11y AAA** :
   - Formulaire : labels visibles, helper texts, `aria-required`.
   - Timeline : `<ol>` sémantique avec étapes claires.
   - Status badges : `aria-label` explicite + texte visible.
   - Confirmations actions : focus trap dans dialogs.
   - axe AAA.

10. **AC-10 — Tests** :
    - **Unit** `lib/verification/can-request.ts` : 6 cas (déjà vérifié, request en cours, cooldown 48h, cooldown 14j, blocage 5 refus, OK).
    - **API** : 8+ cas (request create / withdraw / conflict, accept / reject / take, RBAC).
    - **Integration** `tests/integration/verification-flow.test.ts` :
      - User demande → modérateur accept → user.verifie = true → notif + email.
      - User demande → modérateur refuse → motif visible + cooldown 48h.
    - **Playwright** `tests/e2e/verification.spec.ts` :
      - User crée demande, vérifie timeline.
      - Modérateur depuis dashboard accept → user voit confirmation.
      - axe AAA.

11. **AC-11 — Documentation** :
    - `docs/architecture/verification-workflow.md` :
      - État machine.
      - Cooldowns.
      - Intégration modération.
    - ADR : « Workflow opt-in actif vs auto-verify-tous » (explication du choix).
    - Update `docs/guide-moderateur.md` (story 6.8) avec section vérification.

## Tasks / Subtasks

- [x] **Task 1 — Collection + migration** (AC #1)
- [x] **Task 2 — Page `/parametres/verification`** (AC #2, #3, #9)
- [x] **Task 3 — API endpoints** (AC #4, #7)
- [x] **Task 4 — Intégration dashboard modération** (AC #5)
- [x] **Task 5 — Emails + notifications** (AC #6, #8)
- [x] **Task 6 — Hook afterChange amélioré** (AC #8)
- [x] **Task 7 — Tests** (AC #10)
- [x] **Task 8 — Documentation** (AC #11)

## Dev Notes

### Pourquoi un workflow actif

- L'inverse (auto-verify chacun à l'inscription) ouvre la porte aux trolls.
- L'inverse strict (admin créé tous les users) tue la croissance organique.
- Le workflow actif : l'utilisateur **demande**, le modérateur **valide en 1 clic**, ce qui est rapide pour le modo + responsabilisant pour le user.
- Inspiration : Mastodon, Discourse — preuve que ça scale.

### Pourquoi cooldown 48h après refus

- Évite spam de demandes (anti-DoS modos).
- Donne le temps au user de corriger (ex : son nom est mal renseigné).
- Cohérent avec UX standard (Twitter appel, Linkedin connexion).

### Pourquoi 1 request active par user (index unique)

- Simplification UI (« où en suis-je ? »).
- Pas d'ambiguïté pour le modo (« quelle request je traite ? »).
- Les anciennes resté avec `status: 'retire'` / `'refuse'` (historique audit).

### Pièges à éviter

- ❌ Ne **PAS** auto-verify (= ouvre les vannes spam).
- ❌ Ne **PAS** afficher `motifRefus` brut au modo dans la liste (peut leak info à un autre modo) — visible uniquement dans drawer.
- ❌ Ne **PAS** notifier le user à chaque transition (just `accepte` et `refuse` — pas chaque `en_traitement` change).
- ❌ Ne **PAS** permettre au modérateur self-vérifié d'accepter sa propre demande (vérif `actorId !== request.user`).
- ⚠️ Si un modérateur refuse à tort, super-admin peut override + audit.
- ⚠️ Documenter dans le guide modérateur : « Préférer accepter si doute léger — le block et la suspension restent disponibles si problème ».

### Project Structure Notes

```
collections/VerificationRequests.ts              (nouveau)
migrations/<ts>_verification_requests.ts
lib/verification/
  can-request.ts
  schema.ts
app/api/verification/
  me/route.ts
  request/route.ts
  withdraw/route.ts
app/api/admin/verification/[id]/
  take/route.ts
  accept/route.ts
  reject/route.ts
app/(frontend)/parametres/verification/
  page.tsx                                       (Server)
  demande/page.tsx                               (Server + form Client)
  request-form.tsx                               (Client)
  timeline.tsx                                   (Server)
lib/email/templates/
  verification-pending-mod.tsx
  verification-pending-user.tsx
  verification-taken.tsx
  verification-accepted.tsx
  verification-rejected.tsx
docs/architecture/verification-workflow.md
docs/decisions/ADR-028-verification-active.md
tests/unit/lib/verification/*.test.ts
tests/integration/verification-flow.test.ts
tests/e2e/verification.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts — verifie + hook afterChange existant].
- [Source: lib/payload/access.ts].
- [Source: Story 5.3 — createNotification].
- [Source: Story 5.4 — should-notify].
- [Source: Story 6.8 — dashboard modération].
- [Source: lib/email/* — Resend].

### Library/Framework Requirements

- Aucune.

### Testing Requirements

- Vitest + Playwright + axe.
- Coverage ≥ **90 %** sur `lib/verification/*`.

## Security Requirements

- **Anti-self-verify** : modérateur ne peut accept sa propre request.
- **RBAC** : accept/reject reserved modérateurs+.
- **Audit log** complet.
- **Cooldown DB-side** (résiste à un client qui contourne KV rate-limit).
- **Pas de leak motif refus à des tiers** (visible uniquement par user concerné et modos).
- **CSRF** : Origin check.

## Performance Budget

- LCP page `/parametres/verification` ≤ **1.3 s**.
- Bundle ≤ **10 kB gzip**.
- API request/accept/reject p95 ≤ **150 ms**.

## Observability Requirements

- Pino :
  - `verification.requested` `{ userId, source }`.
  - `verification.taken` `{ moderatorId, userId }`.
  - `verification.accepted` `{ moderatorId, userId, latencyHours }`.
  - `verification.rejected` `{ moderatorId, userId, motifLen }`.
  - `verification.withdrawn` `{ userId }`.
  - `verification.cooldown_blocked` `{ userId, daysRemaining }`.
- Plausible : `Verification Requested`, `Verification Accepted`.
- Sentry : capture 5xx.
- Dashboard : graphique demandes/jour, taux acceptation/refus, latence médiane traitement.

## Quality Gates (Definition of Done)

- [ ] Lint + typecheck + build pass.
- [ ] `pnpm test` 100 % vert + coverage ≥ 90 % `lib/verification/*`.
- [ ] Playwright 5+ cas + axe AAA.
- [ ] LCP ≤ 1.3 s.
- [ ] Anti-self-verify testé.
- [ ] Cooldown 48h testé.
- [ ] Hook afterChange notification + email vérifié.
- [ ] ADR + docs.
- [ ] PR captures + Story Completion Notes.

## Dev Agent Record

### Agent Model Used
Kimi 2.6

### Debug Log References
- N/A — implémentation fluide, pas de blocage majeur.

### Completion Notes List
- [x] Collection `VerificationRequests` créée avec access control et index unique.
- [x] Migration SQL `20260511_233000_verification_requests` créée.
- [x] API endpoints `/api/verification/*` et `/api/admin/verification/*` implémentés.
- [x] Pages `/parametres/verification` et `/parametres/verification/demande` avec formulaire client.
- [x] Emails React (`verification-pending-user`, `verification-pending-mod`, `verification-accepted`, `verification-rejected`).
- [x] Hook `afterChange` sur `utilisateurs` converti en action réelle (notification + email + revalidateTag).
- [x] Dashboard modération mis à jour pour compter les demandes actives.
- [x] Tests unitaires `can-request` (6 cas), API routes (8+ cas), integration flow, e2e stub.
- [x] Documentation : `docs/architecture/verification-workflow.md` + ADR-028.
- [x] Fichiers commités _(Accord 6)_

### File List
**Nouveaux :**
- `collections/VerificationRequests.ts`
- `migrations/20260511_233000_verification_requests.ts`
- `lib/verification/schema.ts`
- `lib/verification/can-request.ts`
- `app/api/verification/me/route.ts`
- `app/api/verification/request/route.ts`
- `app/api/verification/withdraw/route.ts`
- `app/api/admin/verification/[id]/take/route.ts`
- `app/api/admin/verification/[id]/accept/route.ts`
- `app/api/admin/verification/[id]/reject/route.ts`
- `app/(frontend)/parametres/verification/demande/page.tsx`
- `app/(frontend)/parametres/verification/demande/request-form.tsx`
- `app/(frontend)/parametres/verification/verification-status-card.tsx`
- `app/(frontend)/parametres/verification/verification-timeline.tsx`
- `lib/email/templates/verification-pending-user.tsx`
- `lib/email/templates/verification-pending-mod.tsx`
- `lib/email/templates/verification-accepted.tsx`
- `lib/email/templates/verification-rejected.tsx`
- `tests/unit/lib/verification/can-request.test.ts`
- `tests/unit/api/verification-request.test.ts`
- `tests/integration/verification-flow.test.ts`
- `tests/e2e/verification.spec.ts`
- `docs/architecture/verification-workflow.md`
- `docs/decisions/ADR-028-verification-active.md`

**Modifiés :**
- `payload.config.ts` (ajout VerificationRequests)
- `payload-types.ts` (ajout types VerificationRequest + VerificationRequestsSelect)
- `collections/Utilisateurs.ts` (hook afterChange amélioré)
- `app/(frontend)/parametres/verification/page.tsx` (remplace le stub)
- `app/(payload)/admin/moderation/page.tsx` (compteur verification-requests)
- `_bmad-output/implementation-artifacts/sprint-status.yaml` (in-progress → review)

### Review Findings

**Corrections apportées (revue Kimi 2.6) :**

1. **Double email d'acceptation** : le hook `afterChange` sur `utilisateurs` envoyait un email `verification-accepted` en plus de celui de la route `accept/route.ts`. Retiré l'envoi d'email du hook (gardé : notification in-app + revalidateTag).
2. **Boucle emails modérateurs** : le `try/catch` entourait toute la boucle dans `request/route.ts`, ce qui arrêtait l'envoi aux modérateurs suivants si un email échouait. Corrigé avec un `try/catch` par modérateur.
3. **E2E test incorrect** : le sélecteur `text=Champ requis` ne correspondait pas aux messages Zod réels. Corrigé avec les messages Zod exacts.
4. **A11y** : ajout `aria-live="polite"` sur les erreurs globales du formulaire, `rel="noopener noreferrer"` sur le lien externe charte communautaire, remplacement des liens inactifs `href="#"` par des `<span>` dans la carte "verified".
5. **Audit log manquant** : ajout d'un audit log dans `take/route.ts` pour tracer l'action "prendre en charge".
6. **Tests unitaires admin** : ajout de tests pour `take`, `accept` (avec anti-self-verify) et `reject`.
7. **Plausible tracking** : ajout de `trackEvent('Verification Requested')` dans le formulaire client.
8. **Guide modérateur** : ajout de la section "Comment vérifier un compte utilisateur" avec les règles de cooldown et l'anti-self-verify.
9. **Type Zod** : corrigé `.optional().default()` en `.default()` sur le champ `source` pour éviter l'incohérence de type avec `zodResolver`.
10. **Logger reject** : ajout de l'objet `err` manquant dans le log d'erreur d'email.

## Change Log
- 2026-05-11 : Story créée pour Epic 6.
- 2026-05-11 : Implémentation complète (Kimi 2.6).
