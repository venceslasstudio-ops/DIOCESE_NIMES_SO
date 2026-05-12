# Story 6.6 : Paramètres confidentialité (visibilité profil, réception messagerie, blocage utilisateurs, vie paroisse, consentement)

Status: draft

## Story

En tant qu'**utilisateur**,
je veux **contrôler qui voit mon profil (paroisse uniquement / utilisateurs connectés / public / privé), qui peut m'envoyer des messages (tous les utilisateurs vérifiés / ma paroisse uniquement / personne), gérer ma liste de personnes bloquées, choisir la visibilité de mon nom dans la vie de la paroisse (décès/mariage/baptême), et retrouver mes consentements (CGU, confidentialité, cookies)**,
afin de **garder une maîtrise réelle de mon empreinte numérique dans la communauté paroissiale, et avoir des choix explicites plutôt que des défauts implicites**.

## Contexte et dépendances

- **Pré-requis** : Story 1.4 (auth), 1.7 (Utilisateurs), 2.10 / 2.11 (VieParoisse + consentement existant), 4.10 / 4.11 (Messagerie + modération), 6.1 (profil), 6.3 (`<SettingsShell>`).
- **Couplages aval** : Story 6.7 (suppression compte — relie au consentement), 6.8 (modération — signalements bloqueurs/bloqués), 7.9 (profils publics).
- **Existant** : `app/(frontend)/parametres/page.tsx` contient déjà un `<VieParoisseToggle>` (story 2.11) — à **migrer ici**.

## Acceptance Criteria

1. **AC-1 — Schéma `privacyPrefs`** :
   - Nouveau champ json `utilisateurs.privacyPrefs` :
     ```ts
     interface PrivacyPrefs {
       version: 1
       profileVisibility: 'private' | 'paroisse' | 'verifies' | 'public'
       // private = personne ne peut voir (à part super-admin/modos)
       // paroisse = membres vérifiés de ma paroisse principale
       // verifies = tous les utilisateurs-vérifiés
       // public = visible sans connexion (SEO + lecture seule)
       messageFromWhom: 'nobody' | 'paroisse' | 'verifies'
       // nobody = personne ne peut m'écrire (sauf modos)
       // paroisse = membres vérifiés de ma paroisse principale
       // verifies = tous les utilisateurs-vérifiés
       vieParoisseDisplay: 'invisible' | 'initial' | 'full'
       // invisible = mon nom n'apparaît pas dans Vie Paroisse même si consentement donné
       // initial = "M. D." (initiale prénom + initiale nom)
       // full = "Marc Dupont"
       searchableInDirectory: boolean   // visible dans /equipe ou /communaute/membres (V2)
       showInBenevolatBoard: boolean    // mes prises de mission sont visibles (default true)
       allowComments: boolean           // les autres peuvent commenter sur mes contenus (default true)
       cookies: { analytics: boolean; preferences: boolean }
       // analytics = Plausible (cookieless en réalité, mais opt-in explicite si on ajoute un GA)
       // preferences = cookie thème, locale (toujours nécessaire — mais on rend visible)
     }
     ```
   - Defaults à la création :
     - `profileVisibility: 'paroisse'`.
     - `messageFromWhom: 'paroisse'`.
     - `vieParoisseDisplay: 'initial'`.
     - `searchableInDirectory: false` (opt-in).
     - `showInBenevolatBoard: true`.
     - `allowComments: true`.
     - `cookies: { analytics: true, preferences: true }`.
   - Validation Zod.

2. **AC-2 — Collection `BlockedUsers`** :
   - `collections/BlockedUsers.ts` :
     ```ts
     {
       slug: 'blocked-users',
       fields: [
         { name: 'user', type: 'relationship', relationTo: 'utilisateurs', required: true, index: true },
         { name: 'blocked', type: 'relationship', relationTo: 'utilisateurs', required: true, index: true },
         { name: 'reason', type: 'select', options: ['spam','harcelement','contenu_inapproprie','autre'] },
         { name: 'note', type: 'textarea', maxLength: 200 },
         { name: 'createdAt', type: 'date' },  // auto
       ],
       indexes: [
         { fields: ['user', 'blocked'], unique: true },  // pas de doublon
       ]
     }
     ```
   - Access control : read/create/delete = user propriétaire + super-admin/modérateur.
   - **Symétrique** : si A bloque B, alors :
     - B ne peut plus envoyer de message à A (vérification dans `lib/messagerie/can-send-message.ts` story 4.10).
     - B ne voit plus les commentaires de A (filtrage côté API).
     - A ne voit plus les commentaires de B.
     - **Pas de notification** au bloqué (silencieux par design — UX standard Twitter/IG).

3. **AC-3 — API endpoints** :
   - `GET /api/preferences/privacy` : retourne `PrivacyPrefs` du user.
   - `PATCH /api/preferences/privacy` : Zod deep-partial, retourne `PrivacyPrefs` final. Rate-limit 30/60s.
   - `GET /api/blocked-users?cursor=&limit=20` : liste paginée des users bloqués (avec leurs nom + avatar pour reconnaître, **mais pas leur email/paroisse** pour limiter le leak).
   - `POST /api/blocked-users` : body `{ blockedUserId, reason, note? }`. Crée le doc + invalide les caches de messagerie. Rate-limit 20/h.
   - `DELETE /api/blocked-users/[id]` : débloquer. Rate-limit 20/h.
   - `GET /api/preferences/privacy/who-sees-me` : endpoint **info** (cf. AC-7) qui retourne `{ visibleTo: 'paroisse'|'verifies'|'public'|'private', estimatedCount: number }` (compte approximatif d'utilisateurs voyant le profil).

4. **AC-4 — Page `/parametres/confidentialite`** :
   - **Server Component** avec `<SettingsShell>`.
   - SSR initial : prefs + liste bloqués (1ère page).
   - **Sections** :
     1. **Visibilité de mon profil** (radio group 4 options + explication) :
        - Private : « Personne ne voit ton profil. Tu restes dans la communauté mais en silencieux. »
        - Paroisse : « Seuls les membres vérifiés de [ta paroisse] te voient. » (recommandé)
        - Vérifiés : « Tous les utilisateurs vérifiés peuvent te voir. »
        - Public : « Visible sur internet (référencement Google). Recommandé pour les responsables EAP/prêtres. »
        - Encart info : « Tu peux toujours commenter et participer — ce paramètre n'affecte que ce que les autres voient de toi. »
        - Lien « Qui me voit en ce moment ? » → modal qui appelle `who-sees-me`.
     2. **Messagerie privée** (radio group) :
        - Personne / Ma paroisse / Tous les vérifiés.
        - Si « personne » : encart « Tu ne pourras pas recevoir de message mais les modérateurs peuvent toujours te contacter. »
     3. **Vie de la paroisse** (radio + référence story 2.11) :
        - Invisible / Initiales (« M. D. ») / Nom complet.
        - Encart RGPD : « Ces choix s'appliquent aux décès, mariages et baptêmes te concernant ou concernant ta famille proche, **après consentement explicite** au moment de la publication. »
        - **C'est ici que vit le toggle actuel** (`<VieParoisseToggle>` migré).
     4. **Annuaire & bénévolat** (toggles) :
        - « Apparaître dans l'annuaire des membres (v2) » — toggle désactivé visuellement avec « Disponible bientôt » si V2 pas livré.
        - « Mes prises de mission de bénévolat sont visibles » — toggle.
        - « J'accepte les commentaires sur mes publications » — toggle.
     5. **Personnes bloquées** :
        - Liste paginée avec avatar + nom + bouton « Débloquer » (confirm).
        - Empty state : « Tu n'as bloqué personne. Pour bloquer un utilisateur, ouvre son profil et clique sur ⋮ → Bloquer. »
        - Pas de fonction « Ajouter ici » — le block se fait depuis le profil de l'autre (UX standard).
     6. **Cookies** :
        - Toggle Analytics (Plausible) → en réalité Plausible est cookieless, donc texte explicatif : « Notre analytique respecte ta vie privée (pas de cookie, anonyme). Ce toggle désactive l'envoi de tout événement. »
        - Toggle Préférences → activé toujours obligatoire (cookie thème) — texte explicatif.
     7. **Mes consentements** :
        - Affichage read-only : CGU acceptées le `<date>` (version X), Confidentialité acceptée le `<date>` (version Y).
        - Lien vers `/legal/cgu` et `/legal/confidentialite` (story 9.7).
        - Bouton « Voir l'historique de mes consentements » (story 9.7 livrera l'historique — sinon stub).
     8. **Mes données** (raccourci vers story 6.7) :
        - Lien CTA « Exporter mes données (RGPD) » → `/parametres/compte/export`.
        - Lien CTA « Supprimer mon compte » → `/parametres/compte/supprimer`.

5. **AC-5 — Application effective des préférences** :
   - **Profile visibility** : les Server Components qui rendent `/equipe/[slug]`, `/profils/[id]` (V2), feed annonces avec auteur, comments, doivent appeler `lib/privacy/can-see-profile.ts(viewer, target) → boolean` :
     ```ts
     function canSeeProfile(viewer: User | null, target: User): boolean {
       if (target.privacyPrefs?.profileVisibility === 'public') return true
       if (!viewer) return false  // private/paroisse/verifies nécessitent auth
       if (viewer.id === target.id) return true
       if (isSuperAdmin(viewer) || isModerateur(viewer)) return true
       const v = target.privacyPrefs?.profileVisibility ?? 'paroisse'
       if (v === 'private') return false
       if (v === 'verifies') return viewer.verifie === true
       if (v === 'paroisse') return viewer.verifie === true && viewer.paroisse?.id === target.paroisse?.id
       return false
     }
     ```
   - Si non-visible : afficher « Profil privé » / « Cet utilisateur n'apparaît plus » selon contexte.
   - **Messagerie** : `lib/messagerie/can-send-message.ts(from, to) → { ok: boolean; reason?: string }` mis à jour :
     - Si `to.privacyPrefs.messageFromWhom === 'nobody'` → 403.
     - Si `to.privacyPrefs.messageFromWhom === 'paroisse'` ET from pas dans même paroisse → 403.
     - Si `to.privacyPrefs.messageFromWhom === 'verifies'` ET from non-verifie → 403.
     - Si `BlockedUsers` (to bloque from) → 403 silencieux (même message qu'un cas 'nobody').
     - Modérateurs/super-admins : toujours autorisés.
   - **Vie paroisse** : `lib/vie-paroisse/get-display-name.ts(personData, viewerContext) → string` retourne `nomComplet`, `initiales`, ou `''` (caché) selon `vieParoisseDisplay`.
   - **Commentaires** : si `target.privacyPrefs.allowComments === false`, le formulaire de commentaire est masqué côté UI + API rejette (403). Les commentaires existants restent visibles (sauf si l'utilisateur les supprime manuellement — pas de bulk action ici).
   - **Bloqués** : `lib/blocked/is-blocked.ts(viewerId, otherId) → boolean` consulté dans :
     - Feed commentaires (filtrer).
     - Messagerie inbox (cacher les threads avec bloqué — sauf modos qui voient tout).
     - Notifications (ne pas créer de notif si l'auteur d'action est bloqué).

6. **AC-6 — A11y AAA** :
   - Radio groups : `<fieldset><legend>Visibilité de mon profil</legend>`.
   - Chaque option a une description visible — pas dans tooltip (a11y mobile).
   - Toggle cookies (préférences) : `aria-disabled="true"` + explication.
   - Liste bloqués : `<ul role="list">` avec `<li>` items focusables.
   - Bouton « Débloquer » : confirm dialog (`<dialog>` ou shadcn `<AlertDialog>`).
   - Modal « Qui me voit » : focus trap, escape to close.
   - axe AAA 0 violation.

7. **AC-7 — Modal « Qui me voit en ce moment ? »** :
   - Affiche un résumé visuel :
     - **Mode courant** : Paroisse → « Membres vérifiés de Bethléem ».
     - **Estimation** : « Environ 42 personnes peuvent voir ton profil. » (compte approximatif des verifie=true dans la paroisse).
     - **Tableau** des permissions effectives :
       - Profil visible : oui / non / restreint.
       - Recevoir messages : oui / non.
       - Apparaître dans Vie Paroisse : initiale / nom complet / invisible.
     - Bouton « Modifier » qui scroll vers la section concernée.
   - Endpoint `GET /api/preferences/privacy/who-sees-me` :
     - Compte les `utilisateurs` matching la visibilité courante.
     - Cache 5 min.

8. **AC-8 — Block depuis un profil tiers** :
   - Ajouter un menu `⋮` (kebab) sur les profils tiers (`/profils/[id]`, story 7.9) + sur les commentaires + sur les threads de messagerie :
     - « Bloquer cet utilisateur » → POST `/api/blocked-users` + toast confirm.
     - « Signaler » → ouvre flow signalement story 2.8 / 6.8.
   - Confirm dialog avec choix raison (optionnel) avant block.
   - Après block :
     - L'auteur disparaît du feed du bloqueur.
     - Si messagerie ouverte : thread caché ou marqué « Utilisateur bloqué » selon UX.
   - **Pas de notification** au bloqué.

9. **AC-9 — Tests** :
   - **Unit** `lib/privacy/can-see-profile.test.ts` : matrice (viewer null/auth/verified, target visibility × 4) = 16+ cas.
   - **Unit** `lib/blocked/is-blocked.test.ts` : 6 cas (block, unblock, symétrie, modos bypass).
   - **Unit** `lib/messagerie/can-send-message.test.ts` (modifié) : 10 cas couvrant les 3 messageFromWhom + block + verified.
   - **Unit** `lib/vie-paroisse/get-display-name.test.ts` : 4 cas (full/initial/invisible/no-pref).
   - **API** `app/api/preferences/privacy/route.test.ts`.
   - **API** `app/api/blocked-users/route.test.ts` : CRUD + symétrie + 422 self-block.
   - **Integration** `tests/integration/privacy-flow.test.ts` :
     - User A pref private → user B ne voit pas A.
     - User A pref paroisse, B même paroisse vérifié → voit.
     - User A bloque B → B ne peut plus écrire à A.
   - **Playwright** `tests/e2e/privacy-settings.spec.ts` :
     - Changement profile visibility persistance.
     - Liste bloqués + débloquer.
     - Modal qui me voit.
     - Migration `<VieParoisseToggle>` fonctionne.
     - axe AAA.

10. **AC-10 — Documentation** :
    - `docs/architecture/privacy-preferences.md` :
      - Matrice `canSeeProfile`.
      - Diagramme bloquer / débloquer (symétrie).
      - Application dans messagerie, commentaires, notifs, vie paroisse.
    - ADR : « Pourquoi block silencieux » (UX standard, anti-harcèlement).
    - ADR : « Pourquoi 4 niveaux de visibility » (granularité communauté ≠ public ≠ verifies ≠ private).
    - Update `docs/architecture/access-control.md` pour intégrer privacy comme couche additionnelle.

## Tasks / Subtasks

- [ ] **Task 1 — Modèle de données** (AC #1, #2)
  - [ ] 1.1 Ajout `privacyPrefs` dans Utilisateurs + migration default.
  - [ ] 1.2 Collection `BlockedUsers` + migration + index unique composite.
  - [ ] 1.3 Zod schemas.

- [ ] **Task 2 — Helpers application** (AC #5)
  - [ ] 2.1 `lib/privacy/can-see-profile.ts` + tests.
  - [ ] 2.2 `lib/blocked/is-blocked.ts` + cache LRU `lib/cache/lru.ts` (5 min / user-paire) si pas déjà existant.
  - [ ] 2.3 Update `lib/messagerie/can-send-message.ts` (story 4.10).
  - [ ] 2.4 `lib/vie-paroisse/get-display-name.ts`.
  - [ ] 2.5 Filtrage commentaires + notifs côté API.

- [ ] **Task 3 — API endpoints** (AC #3)
  - [ ] 3.1 `app/api/preferences/privacy/route.ts`.
  - [ ] 3.2 `app/api/preferences/privacy/who-sees-me/route.ts`.
  - [ ] 3.3 `app/api/blocked-users/route.ts` (GET/POST).
  - [ ] 3.4 `app/api/blocked-users/[id]/route.ts` (DELETE).

- [ ] **Task 4 — Page `/parametres/confidentialite`** (AC #4, #6, #7)
  - [ ] 4.1 Server Component avec `<SettingsShell>`.
  - [ ] 4.2 Section visibilité (radio group).
  - [ ] 4.3 Section messagerie.
  - [ ] 4.4 Section vie paroisse (migration `<VieParoisseToggle>`).
  - [ ] 4.5 Section annuaire/bénévolat/commentaires.
  - [ ] 4.6 Section bloqués (liste paginée + débloquer).
  - [ ] 4.7 Section cookies.
  - [ ] 4.8 Section consentements + raccourcis RGPD.
  - [ ] 4.9 Modal qui me voit.

- [ ] **Task 5 — Block depuis profil tiers** (AC #8)
  - [ ] 5.1 `components/profile/profile-menu.tsx` (kebab menu + actions block/signaler).
  - [ ] 5.2 Intégration profil tiers, commentaires, messagerie thread.

- [ ] **Task 6 — Tests** (AC #9)
  - [ ] 6.1 Unit canSeeProfile (16 cas).
  - [ ] 6.2 Unit isBlocked (6).
  - [ ] 6.3 Unit canSendMessage (10).
  - [ ] 6.4 Unit getDisplayName (4).
  - [ ] 6.5 API tests.
  - [ ] 6.6 Integration.
  - [ ] 6.7 Playwright + axe.

- [ ] **Task 7 — Documentation** (AC #10)
  - [ ] 7.1 `docs/architecture/privacy-preferences.md`.
  - [ ] 7.2 ADR block silencieux.
  - [ ] 7.3 ADR 4 niveaux visibility.
  - [ ] 7.4 Update access-control.md.

## Dev Notes

### Cache canSeeProfile

Appelé potentiellement N fois par page (feed annonces avec 20 auteurs distincts). Mémoizer par requête :

```ts
// Dans la route SSR
const visibilityCache = new Map<number, boolean>()
function canSeeProfileCached(viewer, target) {
  const k = target.id
  if (!visibilityCache.has(k)) visibilityCache.set(k, canSeeProfile(viewer, target))
  return visibilityCache.get(k)!
}
```

Pas de cache global (les prefs changent en cours de session).

### Symétrie du block

Si A bloque B, deux directions sont coupées :
- A ne voit plus B (filtrage côté lecture A).
- B ne peut plus écrire à A (blocage côté lecture B + côté écriture).

**Implémentation** : la table a une seule direction (`user=A, blocked=B`), et `isBlocked(viewerId, otherId)` fait deux queries (`OR`) :
```sql
SELECT 1 FROM blocked_users WHERE
  (user = $viewer AND blocked = $other) OR (user = $other AND blocked = $viewer)
LIMIT 1
```

→ Couvre les deux directions sans double row.

### Cache LRU pour isBlocked

Cette fonction est appelée dans le hot path (chaque comment render, chaque thread inbox, chaque notif). LRU 5 min, taille 1000 paires (userId, otherId).

```ts
// lib/cache/lru.ts (à créer si absent)
export class LRU<K, V> {
  // implémentation classique map + Doubly Linked List
}
```

### Visibility public vs SEO

- Si `profileVisibility: 'public'` → la page profil est rendue avec `<meta name="robots" content="index,follow">`.
- Sinon → `<meta name="robots" content="noindex,nofollow">`.

### Pièges à éviter

- ❌ Ne **PAS** notifier le bloqué (anti-pattern UX + risque escalade).
- ❌ Ne **PAS** permettre le self-block (return 422).
- ❌ Ne **PAS** oublier la symétrie côté commentaires (les commentaires de B disparaissent du feed de A).
- ❌ Ne **PAS** stocker le block dans `users.blocked = [ids]` (JSONB) — la collection séparée scale mieux et permet reason/note/auditing.
- ❌ Ne **PAS** ignorer les modérateurs/super-admins (bypass nécessaire pour modération).
- ❌ Ne **PAS** rendre `profileVisibility: 'public'` par défaut — choix opt-in conscient.
- ⚠️ Le cache LRU isBlocked doit s'invalider sur POST/DELETE block — appel direct au cache après mutation.
- ⚠️ Tester la migration `<VieParoisseToggle>` : aucun visiteur ne doit perdre son réglage.

### Project Structure Notes

```
collections/Utilisateurs.ts                      (modifié — privacyPrefs)
collections/BlockedUsers.ts                      (nouveau)
migrations/<ts>_privacy_prefs_default.ts
migrations/<ts>_blocked_users.ts
lib/privacy/
  can-see-profile.ts
  privacy-schema.ts
  who-sees-me.ts
lib/blocked/
  is-blocked.ts
lib/cache/
  lru.ts                                         (si absent)
lib/messagerie/
  can-send-message.ts                            (modifié)
lib/vie-paroisse/
  get-display-name.ts                            (nouveau)
app/api/preferences/privacy/
  route.ts
  who-sees-me/route.ts
app/api/blocked-users/
  route.ts
  [id]/route.ts
app/(frontend)/parametres/confidentialite/
  page.tsx                                       (Server)
  visibility-section.tsx                         (Client)
  messaging-section.tsx                          (Client)
  vie-paroisse-section.tsx                       (intègre VieParoisseToggle)
  directory-section.tsx                          (Client)
  blocked-list-section.tsx                       (Client — list + unblock)
  cookies-section.tsx                            (Client)
  consents-section.tsx                           (Server)
  who-sees-me-modal.tsx                          (Client)
components/profile/
  profile-menu.tsx                               (kebab block/signaler)
docs/architecture/privacy-preferences.md
docs/decisions/ADR-021-block-silencieux.md
docs/decisions/ADR-022-4-niveaux-visibility.md
docs/architecture/access-control.md             (modifié)
tests/unit/lib/privacy/*.test.ts
tests/unit/lib/blocked/*.test.ts
tests/integration/privacy-flow.test.ts
tests/e2e/privacy-settings.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts].
- [Source: components/vie-paroisse/vie-paroisse-toggle.tsx (story 2.11)].
- [Source: lib/messagerie/* (story 4.10)].
- [Source: lib/payload/access.ts].
- [Source: docs/architecture/access-control.md].
- [Source: docs/architecture/notifications-dispatcher.md (story 5.8)].

### Library/Framework Requirements

- Aucune nouvelle dépendance.

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium.
- axe AAA.
- Coverage ≥ **90 %** sur `lib/privacy/*`, `lib/blocked/*` (couche métier critique).

## Security Requirements

- **Anti-IDOR** : block uniquement sur la paire (req.user.id, blockedUserId) — refus si autre user dans body.
- **Anti-self-block** : 422 si `blockedUserId === user.id`.
- **Anti-mass-block** : rate-limit 20/h.
- **Anti-leak** : `who-sees-me` retourne un **count approximatif** (arrondi à 5) pour éviter d'inférer adhésion paroisse.
- **Anti-silent-fail** : un block actif **doit** empêcher la création d'une notification (test E2E).
- **Audit** : tout block génère un `AuditLog` `action: 'user.blocked'` avec `actorId`, `targetId`, `reason`.
- **GDPR** : la liste des bloqués est exportable dans l'export RGPD (story 6.7).

## Performance Budget

- LCP page mobile ≤ **1.5 s**.
- Bundle JS ≤ **14 kB gzip**.
- `canSeeProfile` ≤ **0.1 ms** (pure function).
- `isBlocked` p95 ≤ **5 ms** (cache LRU hit) ou **20 ms** (DB miss).
- Modal who-sees-me load ≤ **200 ms** p95.

## Observability Requirements

- Pino :
  - `privacy.update` `{ userId, changedKeys }`.
  - `user.blocked` `{ actorId, targetId, reason }`.
  - `user.unblocked` `{ actorId, targetId }`.
  - `messagerie.denied` `{ fromUserId, toUserId, reason }` (helpful for debugging).
- Plausible :
  - `Privacy Updated` `{ section }`.
  - `User Blocked` (anonyme).
- Sentry : capture toute 5xx.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning.
- [ ] `pnpm typecheck` 0 erreur.
- [ ] `pnpm build:cf` pass.

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert.
- [ ] Coverage ≥ **90 %** sur `lib/privacy/*` et `lib/blocked/*`.
- [ ] Playwright : 5+ cas + axe AAA.

**A11y**
- [ ] axe AAA 0 violation.
- [ ] Navigation clavier complète.
- [ ] Modal who-sees-me focus trap testé.

**Performance**
- [ ] LCP ≤ 1.5 s.
- [ ] Bundle ≤ 14 kB gzip.
- [ ] `isBlocked` p95 ≤ 20 ms.

**Sécurité**
- [ ] Symétrie block testée (A bloque B → B ne peut pas écrire à A).
- [ ] Self-block refusé.
- [ ] Modos bypass testé.
- [ ] Rate-limits.
- [ ] who-sees-me count arrondi.
- [ ] Audit log généré.

**Architecture**
- [ ] ADR block silencieux.
- [ ] ADR 4 niveaux visibility.
- [ ] `docs/architecture/privacy-preferences.md` complet.
- [ ] `docs/architecture/access-control.md` mis à jour.

**Migration**
- [ ] `<VieParoisseToggle>` migré sans perte de réglage utilisateur.
- [ ] Anciens utilisateurs : defaults appliqués automatiquement.

**Documentation**
- [ ] PR : captures sections × états × modal.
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
- 2026-05-11 : Story créée pour Epic 6.
