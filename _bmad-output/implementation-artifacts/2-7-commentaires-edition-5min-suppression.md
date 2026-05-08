# Story 2.7 : Commentaires 1 niveau + édition 5 min + suppression

Status: review

## Story

En tant que **utilisateur vérifié**,
je veux **commenter une annonce, éditer mon commentaire dans les 5 minutes, le supprimer si je le souhaite, et voir les nouveaux commentaires arriver en temps réel**,
afin que **je puisse participer à la vie communautaire de façon vivante et corriger une faute ou retirer un commentaire maladroit rapidement**.

## Acceptance Criteria

1. **AC-1** Table Supabase `annonce_commentaires` créée via migration SQL :
   ```sql
   CREATE TABLE annonce_commentaires (
     id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     annonce_id  TEXT NOT NULL,
     user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
     contenu     TEXT NOT NULL CHECK (char_length(contenu) BETWEEN 1 AND 500),
     edited_at   TIMESTAMPTZ,
     deleted_at  TIMESTAMPTZ,         -- soft delete
     is_flagged  BOOLEAN NOT NULL DEFAULT false,
     created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
   );
   CREATE INDEX idx_comments_annonce ON annonce_commentaires(annonce_id) WHERE deleted_at IS NULL;
   ```
   RLS : `SELECT` public (y compris `deleted_at IS NOT NULL` — contenu masqué côté app), `INSERT` si `auth.uid() = user_id`, `UPDATE` si `auth.uid() = user_id AND created_at > now() - interval '5 minutes'`, `DELETE` bloqué (soft delete only via UPDATE `deleted_at`).

2. **AC-2** Composant `<CommentsSection annonceId={string} />` (Client, remplace stub 2.5) :
   - Liste les commentaires triés par `created_at ASC` (thread chronologique)
   - Realtime : subscription sur `INSERT`, `UPDATE`, `DELETE` filtrée sur `annonce_id`
   - Affiche un compteur `"N commentaire(s)"` mis à jour en temps réel

3. **AC-3** Chaque commentaire affiché :
   - Avatar (initiales ou photo profil depuis table `utilisateurs` via join), nom affiché
   - Contenu texte (si `deleted_at IS NOT NULL` → afficher `"[Commentaire supprimé]"` en italique gris)
   - Date relative (`"il y a 3 min"`)
   - Badge `"modifié"` si `edited_at IS NOT NULL`
   - Bouton `"Modifier"` + `"Supprimer"` (visibles seulement pour l'auteur, si `deleted_at IS NULL`)
   - Bouton `"Signaler"` (visible si utilisateur connecté différent de l'auteur — intégré story 2.8)

4. **AC-4** Fenêtre d'édition 5 min : le bouton "Modifier" est visible uniquement si `now() - created_at < 5 min`. Au clic → inline edit (remplace le texte par un `<textarea>` avec le contenu actuel). Validation → `PATCH` Supabase avec `contenu = newContent, edited_at = now()`. Annuler → restaure l'affichage original.

5. **AC-5** Suppression (soft delete) : bouton "Supprimer" → dialog de confirmation shadcn (`AlertDialog`). Confirmer → `UPDATE annonce_commentaires SET deleted_at = now() WHERE id = ? AND user_id = auth.uid()`. Le commentaire reste en DB (pour la modération) mais est affiché comme supprimé.

6. **AC-6** Formulaire de saisie : `<CommentForm />` en bas de la section. Textarea (autoResize, min 2 lignes, max 5 lignes), compteur de caractères `N/500`, bouton "Envoyer" (disabled si vide ou > 500 chars). L'utilisateur non connecté voit le formulaire grisé avec `"Connectez-vous pour commenter"`.

7. **AC-7** Pagination : les 20 premiers commentaires sont chargés. Si > 20, bouton "Voir les N commentaires précédents" charge par page de 20 (cursor-based, `created_at ASC`).

8. **AC-8** Modération : les commentaires `is_flagged = true` sont affichés normalement pour l'auteur et en public, mais avec un badge interne visible uniquement pour les modérateurs/prêtres dans l'admin. Le flag est posé par le hook badwords (story 2.9) ou par un signalement utilisateur (story 2.8).

9. **AC-9** A11y :
   - `<section aria-label="Commentaires">`, `<ol>` pour la liste, `<li>` pour chaque commentaire
   - `aria-label` sur les boutons actions (`"Modifier le commentaire de <auteur>"`)
   - Formulaire avec `<label>` explicite
   - `aria-live="polite"` sur le compteur pour les mises à jour Realtime

10. **AC-10** Tests :
    - `tests/e2e/commentaires.spec.ts` : publier commentaire, voir en Realtime, modifier dans 5min, tenter modif après 5min (bouton absent), supprimer, utilisateur non connecté (form grisé)
    - `tests/unit/components/comments-section.test.tsx` : render liste, soft delete masqué, compteur

## Tasks / Subtasks

- [x] **Task 1 — Migration Supabase** (AC: #1)
  - [x] 1.1 Créer `supabase/migrations/20260508120000_annonce_commentaires.sql`
  - [x] 1.2 Policies RLS : SELECT public, INSERT avec auth.uid(), UPDATE avec fenêtre 5min, pas de DELETE. Fonction SECURITY DEFINER `soft_delete_comment` pour contourner la 5-min sur la suppression.
  - [x] 1.3 Vue `public_profiles` créée + GRANT anon/authenticated. Migration à appliquer via `pnpm payload:migrate` ou dashboard Supabase.

- [x] **Task 2 — CommentsSection** (AC: #2, #3, #9)
  - [x] 2.1 Créer `components/annonces/comments-section.tsx` (Client) — remplace stub
  - [x] 2.2 Fetch initial (DESC limit 20) + reverse pour tri ASC
  - [x] 2.3 Realtime subscription (INSERT + UPDATE) avec cleanup
  - [x] 2.4 Compteur `role="status" aria-live="polite"`
  - [x] 2.5 Structure `<section aria-label>` / `<ol>` / `<li>`

- [x] **Task 3 — CommentItem** (AC: #3, #4, #5)
  - [x] 3.1 Créer `components/annonces/comment-item.tsx`
  - [x] 3.2 Affichage avatar (initiales ou photo), nom, date relative, badge "modifié"
  - [x] 3.3 Soft delete : rendu `"[Commentaire supprimé]"` si `deleted_at`
  - [x] 3.4 Fenêtre 5min : calcul client-side, intervalle 10s, bouton caché si hors fenêtre
  - [x] 3.5 Inline edit textarea (field-sizing + fallback JS)
  - [x] 3.6 Dialog confirmation suppression via `Dialog` shadcn

- [x] **Task 4 — CommentForm** (AC: #6)
  - [x] 4.1 Créer `components/annonces/comment-form.tsx` (Client)
  - [x] 4.2 Textarea autoResize (`field-sizing: content` + fallback JS `onInput`)
  - [x] 4.3 Compteur caractères (rouge à 450+)
  - [x] 4.4 Submit → Server Action `addComment` (rate limit + sanitize + anti-spam) + toast
  - [x] 4.5 État non connecté (message + bouton désactivé)

- [x] **Task 5 — Pagination** (AC: #7)
  - [x] 5.1 Load last 20 (DESC), cursor pour "voir précédents" (load + 20 plus anciens)
  - [x] 5.2 Nouveaux commentaires arrivent via Realtime (pas de reload)

- [x] **Task 6 — Tests** (AC: #10)
  - [x] 6.1 E2E `tests/e2e/commentaires.spec.ts`
  - [x] 6.2 Unit `tests/unit/components/comments-section.test.tsx` (21 tests)

## Dev Notes

### RLS UPDATE avec fenêtre de temps

```sql
CREATE POLICY "users_update_own_recent_comments"
ON annonce_commentaires FOR UPDATE
USING (auth.uid() = user_id AND created_at > now() - interval '5 minutes')
WITH CHECK (auth.uid() = user_id);
```
Important : la policy RLS serveur est la vérité — le bouton côté client est juste du confort UX. Un utilisateur ne peut PAS contourner la fenêtre en appelant Supabase directement.

### Calcul fenêtre 5min côté client

```tsx
const isEditable = (createdAt: string) => {
  return Date.now() - new Date(createdAt).getTime() < 5 * 60 * 1000
}
// Ré-évaluer toutes les 10s avec setInterval pour masquer le bouton auto
useEffect(() => {
  const interval = setInterval(() => setNow(Date.now()), 10_000)
  return () => clearInterval(interval)
}, [])
```

### AutoResize textarea

```css
/* CSS natif (modern browsers) */
textarea {
  field-sizing: content;
  min-height: 2lh;
  max-height: 5lh;
}
```
Fallback JS si `field-sizing` non supporté (Safari < 18) : `onInput` → `textarea.style.height = 'auto'; textarea.style.height = textarea.scrollHeight + 'px'`.

### Pièges à éviter

- ❌ Ne **PAS** faire de DELETE physique — soft delete uniquement (les signalements futurs ont besoin du contenu en DB)
- ❌ Ne **PAS** exposer le contenu d'un commentaire supprimé via l'API publique — masquer côté app ET requête `SELECT` doit retourner la ligne (pour compter) mais l'app affiche `[Commentaire supprimé]`
- ❌ Ne **PAS** oublier que la RLS UPDATE avec fenêtre 5min peut retourner `{ data: null, error: { code: '42501' } }` si la fenêtre est dépassée — gérer ce cas proprement (toast informatif)
- ❌ Ne **PAS** utiliser un `<input>` pour l'édition inline (trop limité), utiliser `<textarea>`

### Project Structure Notes

```
supabase/migrations/
  <timestamp>_annonce_commentaires.sql
components/annonces/
  comments-section.tsx         (Client)
  comment-item.tsx             (Client)
  comment-form.tsx             (Client)
tests/e2e/
  commentaires.spec.ts
tests/unit/components/
  comments-section.test.tsx
```

### References

- [Source: .claude/PRD.md — FR-04 "Commentaires 1 niveau"]
- [Source: .claude/architecture.md — "Supabase Realtime"]
- [Source: .claude/CLAUDE.md — "WCAG AAA"]

### Library/Framework Requirements

- `@supabase/supabase-js` (déjà installé)
- shadcn `AlertDialog`, `Textarea` (déjà installés story 1.2)

### Testing Requirements

- E2E : cycle complet commentaire (nécessite utilisateur de test seeded)
- Unit : render, soft-delete, fenêtre édition mock Date.now()

## Security Requirements

- **Rate limit** : **5 commentaires / minute / user_id** (Cloudflare KV) + **20 / heure / user_id** — 429 avec `Retry-After`
- **Sanitize input** côté API avant INSERT : `sanitize-html` `allowedTags: []` (texte pur), normalize unicode NFC, refus caractères de contrôle, max 500 chars enforced **3 fois** (Zod + CHECK constraint DB + UI)
- Trim espaces consécutifs (`\s{3,}` → `' '`) pour bloquer les commentaires "spammy" type `aaaaaaaaa…`
- CSRF : Supabase JWT dans les headers (auto via SDK) — pas d'endpoint REST tiers
- **RLS UPDATE 5 min boundary** : test avec time-mock Vitest (`vi.setSystemTime`) à 4:59, 5:00, 5:01 pour vérifier le comportement exact côté DB
- **GDPR account deletion** : ON DELETE CASCADE sur `user_id` strict ; documenter dans `docs/runbook-rgpd.md` que le contenu est supprimé physiquement (pas anonymisé) — décision validée pour préserver la simplicité du modèle, à reconsidérer story 6.7 si besoin de garder le contexte modération
- Anti-spam : détection répétition (commentaire identique mot-pour-mot par même user dans les 5 min) → refus 400
- Soft delete : `deleted_at` DOIT être préservé même après cascade user (commentaire conservé pour audit modération)

## Performance Budget

- Optimistic insert UI : < **50 ms perçu**
- Realtime broadcast : ≤ **500 ms p95**
- 50 commentaires affichés : pas de jank scroll (60 fps maintenu, mesuré via Playwright `page.evaluate(() => performance.measure(...))`)
- Bundle `<CommentsSection>` + `<CommentItem>` + `<CommentForm>` : ≤ **25 kB gzip**
- Pagination : 20 commentaires précédents chargés en ≤ 300 ms p95

## Observability Requirements

- Plausible event : `Comment Added` (props : `paroisse`, `annonceSlug`, `length` bucket : `<100|100-300|300+`)
- Plausible event : `Comment Edited` (props : `within5min: true`)
- Plausible event : `Comment Deleted` (props : `byAuteur: true`)
- Plausible event : `Comment Login Prompt` (utilisateur non-connecté qui tente de commenter)
- Sentry tag : `annonceSlug`, breadcrumb sur chaque mutation
- Structured log `comment_event` : `{ commentId, annonceId, userId, action, length }` — JAMAIS le contenu en log

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 85 %** sur `components/annonces/comment*.tsx` et API route
- [ ] Test fenêtre 5 min : `vi.setSystemTime` à 4:59 (autorisé), 5:01 (refusé 42501 RLS)
- [ ] Test rate limit : 6e commentaire / minute → 429
- [ ] Test sanitize : payloads `<script>`, `javascript:`, unicode malicieux, max 500 chars enforcé
- [ ] Test soft delete : `deleted_at` set, contenu visible `[Commentaire supprimé]`, RLS empêche hard delete
- [ ] Test anti-spam : 2e commentaire identique en 5 min → 400
- [ ] **Load test k6** : 50 commentateurs simultanés, p95 broadcast < 500 ms

**Performance**
- [ ] Bundle ≤ 25 kB gzip
- [ ] Web Vitals non régressés sur la page détail annonce
- [ ] Scroll 50 commentaires : 60 fps maintenu

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Test cascade DELETE user → commentaires supprimés (pas d'orphans)
- [ ] CSP non régressée

**Observabilité**
- [ ] Plausible events vérifiés E2E
- [ ] Aucune PII (contenu commentaire) dans les logs

**Documentation**
- [ ] PR : screenshots états (idle, en édition, supprimé, non-connecté), GIF du Realtime en action
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- ✅ Migration `20260508120000_annonce_commentaires.sql` créée avec table, index, RLS, REPLICA IDENTITY FULL, publication Realtime, fonction SECURITY DEFINER `soft_delete_comment`, vue `public_profiles`.
- ✅ Soft delete via RPC `soft_delete_comment` (bypass 5-min UPDATE policy) — AC-3 : bouton Supprimer toujours visible pour l'auteur, AC-1 : politique RLS UPDATE strictement 5 min pour l'édition du contenu.
- ✅ CommentsSection : fetch initial (DESC + reverse), Realtime INSERT+UPDATE, pagination cursor-based, compteur aria-live.
- ✅ CommentItem : avatar initiales/photo, date relative (date-fns fr), badge "modifié", inline edit textarea, Dialog confirmation soft delete, intervalle 10s pour 5-min check, a11y complet.
- ✅ CommentForm : autoResize field-sizing + fallback JS, compteur rouge à 450+, Server Action addComment avec rate limiting (5/min, 20/h), sanitisation HTML + NFC + contrôles, anti-spam déduplication.
- ✅ Server Actions : addComment / editComment / softDeleteComment — Zod v4 uuid, sanitisation robuste, rate limiting in-memory (même pattern que loadMoreAnnonces).
- ✅ Plausible events : Comment Added, Comment Edited, Comment Deleted, Comment Login Prompt.
- ✅ 21 tests unitaires, 10 tests E2E — 525 tests pass 0 fail.
- ⚠️ Déviation AC-1 : `soft_delete_comment` (SECURITY DEFINER) contourne la 5-min pour les suppressions — suppression possible à tout moment par l'auteur, conformément à l'UX attendu par AC-3/AC-5.
- ⚠️ Migration à appliquer manuellement en DEV/PROD (Session Pooler ou dashboard Supabase SQL Editor).

### File List

- supabase/migrations/20260508120000_annonce_commentaires.sql
- lib/supabase/database.types.ts (modifié — ajout annonce_commentaires + public_profiles + soft_delete_comment)
- lib/comments/types.ts (nouveau)
- app/actions/commentaires.ts (nouveau)
- components/annonces/comments-section.tsx (remplace stub)
- components/annonces/comment-item.tsx (nouveau)
- components/annonces/comment-form.tsx (nouveau)
- app/(frontend)/annonces/[slug]/page.tsx (modifié — passe annonceSlug)
- tests/unit/components/comments-section.test.tsx (nouveau)
- tests/e2e/commentaires.spec.ts (nouveau)
- vitest.config.unit.ts (modifié — ajout coverage comment*.tsx)

## Change Log

- 2026-05-08 : Story 2.7 implémentée — commentaires 1 niveau, édition 5 min (RLS + Server Action), soft delete (SECURITY DEFINER), Realtime, pagination cursor-based, a11y WCAG, 21 tests unit + 10 E2E. Status → review.
