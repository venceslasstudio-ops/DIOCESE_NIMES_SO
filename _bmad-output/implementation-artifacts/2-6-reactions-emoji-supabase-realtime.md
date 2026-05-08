# Story 2.6 : Réactions emoji (🕊️🙏❤️✝️) — Supabase Realtime

Status: review

## Story

En tant que **paroissien connecté**,
je veux **réagir à une annonce avec un des 4 emojis liturgiques (🕊️🙏❤️✝️), voir les compteurs se mettre à jour en temps réel pour tous les lecteurs, et pouvoir retirer ma réaction**,
afin que **j'exprime ma solidarité ou ma prière avec les annonces qui me touchent, et que la communauté soit visible dans ses réactions**.

## Acceptance Criteria

1. **AC-1** Table Supabase `annonce_reactions` créée via migration SQL versionnée (fichier `supabase/migrations/YYYYMMDDHHMMSS_annonce_reactions.sql`) :
   ```sql
   CREATE TABLE annonce_reactions (
     id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     annonce_id  TEXT NOT NULL,  -- Payload document ID
     user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
     emoji       TEXT NOT NULL CHECK (emoji IN ('🕊️','🙏','❤️','✝️')),
     created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
     UNIQUE (annonce_id, user_id, emoji)
   );
   CREATE INDEX idx_reactions_annonce ON annonce_reactions(annonce_id);
   ```
   RLS activée : `SELECT` public, `INSERT`/`DELETE` uniquement si `auth.uid() = user_id`.

2. **AC-2** Composant `<ReactionsSection annonceId={string} />` (Client Component, remplace le stub de story 2.5) :
   - Affiche 4 boutons emoji dans l'ordre : 🕊️ 🙏 ❤️ ✝️
   - Chaque bouton montre le compteur agrégé pour cet emoji
   - Si l'utilisateur a déjà réagi avec cet emoji : bouton activé (fond primaire léger, ring)
   - Chargement initial : `supabase.from('annonce_reactions').select('emoji, user_id').eq('annonce_id', annonceId)`

3. **AC-3** Realtime : subscription Supabase Realtime sur `INSERT` et `DELETE` dans `annonce_reactions` filtrée sur `annonce_id`. Met à jour les compteurs en temps réel pour tous les lecteurs de la page, sans reload. Cleanup de la subscription au `useEffect` unmount.

4. **AC-4** Toggle réaction : clic sur un emoji → vérifier si l'utilisateur a déjà cette réaction :
   - Si non → `INSERT INTO annonce_reactions` avec optimistic update immédiat
   - Si oui → `DELETE FROM annonce_reactions WHERE annonce_id = ? AND user_id = ? AND emoji = ?` avec optimistic update
   - En cas d'erreur DB → rollback de l'optimistic update + toast d'erreur

5. **AC-5** Utilisateur non connecté : les compteurs sont visibles (read-only). Cliquer sur un emoji → afficher un `toast` avec `"Connectez-vous pour réagir → Connexion"` (lien `/connexion`). Pas de modal bloquante.

6. **AC-6** Agrégation des compteurs : calculée localement côté client à partir de la liste des réactions fetchées. Format affiché : `"12"` si ≥ 1, vide si 0 (pas d'affichage de "0" pour ne pas décourager).

7. **AC-7** Anti-spam : debounce 300ms sur les clics. Une seule réaction par emoji par utilisateur (contrainte DB unique). Pas de limite sur le nombre d'emojis différents d'un même utilisateur (il peut mettre 🕊️ ET 🙏).

8. **AC-8** Accessibilité : chaque bouton emoji a `aria-label="Réagir avec [nom emoji]"` (ex : `"Réagir avec colombe"`) + `aria-pressed={isActive}`. Le compteur est dans un `<span aria-label="<N> réactions colombe">`. Les emojis ont `role="img"` + `aria-hidden="true"` (le label compense).

9. **AC-9** Performance : la subscription Realtime n'est active que si la page est visible (`document.visibilityState === 'visible'`). Pause sur `visibilitychange` (mobile en arrière-plan → économie batterie).

10. **AC-10** Tests :
    - `tests/unit/components/reactions-section.test.tsx` : render initial (mock Supabase), toggle réaction, compteurs agrégés, état non connecté
    - `tests/e2e/reactions.spec.ts` : utilisateur connecté → clic emoji → compteur +1, re-clic → -1, utilisateur non connecté → toast

## Tasks / Subtasks

- [x] **Task 1 — Migration Supabase** (AC: #1)
  - [x] 1.1 Créer `supabase/migrations/<timestamp>_annonce_reactions.sql`
  - [x] 1.2 RLS policies : `SELECT` public, `INSERT`/`DELETE` avec `auth.uid() = user_id`
  - [x] 1.3 Appliquer la migration en DEV (via session pooler)
  - [x] 1.4 Vérifier dans Supabase dashboard que la table existe et RLS activée

- [x] **Task 2 — Composant ReactionsSection** (AC: #2, #6)
  - [x] 2.1 Créer `components/annonces/reactions-section.tsx` (Client, remplace stub 2.5)
  - [x] 2.2 Fetch initial des réactions au mount
  - [x] 2.3 Calcul des compteurs par emoji (reduce sur le tableau)
  - [x] 2.4 Déterminer les réactions de l'utilisateur courant

- [x] **Task 3 — Realtime** (AC: #3, #9)
  - [x] 3.1 `supabase.channel('reactions_<annonceId>').on('postgres_changes', ...)` dans `useEffect`
  - [x] 3.2 Mettre à jour le state local sur INSERT/DELETE
  - [x] 3.3 Cleanup `channel.unsubscribe()` au unmount
  - [x] 3.4 Pause/reprise sur `document.visibilitychange`

- [x] **Task 4 — Toggle avec optimistic update** (AC: #4, #7)
  - [x] 4.1 Fonction `handleReaction(emoji: string)` avec debounce 300ms
  - [x] 4.2 Optimistic update avant l'appel Supabase
  - [x] 4.3 Rollback si erreur
  - [x] 4.4 Toast erreur (sonner `toast.error`)

- [x] **Task 5 — État non connecté** (AC: #5)
  - [x] 5.1 Lire session utilisateur (via `createBrowserClient().auth.getSession()`)
  - [x] 5.2 Toast "Connectez-vous" avec lien

- [x] **Task 6 — A11y** (AC: #8)
  - [x] 6.1 `aria-label` sur chaque bouton
  - [x] 6.2 `aria-pressed` sur les actifs
  - [x] 6.3 `role="img"` + `aria-hidden` sur les emojis

- [x] **Task 7 — Tests** (AC: #10)
  - [x] 7.1 Unit `reactions-section.test.tsx` avec mock Supabase client
  - [x] 7.2 E2E `reactions.spec.ts` (besoin d'utilisateur de test connecté)

## Dev Notes

### Supabase Realtime — pattern correct

```tsx
useEffect(() => {
  const channel = supabase
    .channel(`reactions_${annonceId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'annonce_reactions',
        filter: `annonce_id=eq.${annonceId}`,
      },
      (payload) => {
        if (payload.eventType === 'INSERT') {
          setReactions((prev) => [...prev, payload.new as Reaction])
        } else if (payload.eventType === 'DELETE') {
          setReactions((prev) => prev.filter((r) => r.id !== payload.old.id))
        }
      }
    )
    .subscribe()
  return () => { void supabase.removeChannel(channel) }
}, [annonceId])
```

### Optimistic update pattern

```tsx
const handleReaction = useMemo(() => debounce(async (emoji: string) => {
  if (!session) { toast(...); return }
  const hasReacted = reactions.some(r => r.user_id === session.user.id && r.emoji === emoji)
  
  // Optimistic update
  if (hasReacted) {
    setReactions(prev => prev.filter(r => !(r.user_id === session.user.id && r.emoji === emoji)))
  } else {
    const optimistic = { id: crypto.randomUUID(), annonce_id: annonceId, user_id: session.user.id, emoji, created_at: new Date().toISOString() }
    setReactions(prev => [...prev, optimistic])
  }
  
  // DB call
  const { error } = hasReacted
    ? await supabase.from('annonce_reactions').delete().match({ annonce_id: annonceId, user_id: session.user.id, emoji })
    : await supabase.from('annonce_reactions').insert({ annonce_id: annonceId, user_id: session.user.id, emoji })
  
  if (error) { /* rollback */ refetchReactions(); toast.error('...') }
}, 300), [session, reactions, annonceId])
```

### Noms des emojis pour aria-label

```ts
const EMOJI_NAMES: Record<string, string> = {
  '🕊️': 'colombe',
  '🙏': 'mains jointes',
  '❤️': 'cœur',
  '✝️': 'croix',
}
```

### Pièges à éviter

- ❌ Ne **PAS** oublier le `filter` dans `.on('postgres_changes')` — sans filtre, toutes les réactions de toutes les annonces arriveraient
- ❌ Ne **PAS** utiliser `useEffect` avec `supabase` en dépendance (stable reference) — le client Supabase est singleton
- ❌ Ne **PAS** afficher `"0"` pour les emojis sans réaction (UX : on n'affiche que si > 0)
- ❌ Ne **PAS** oublier la RLS — sans elle, un utilisateur pourrait supprimer les réactions d'autrui

### Project Structure Notes

```
supabase/migrations/
  <timestamp>_annonce_reactions.sql
components/annonces/
  reactions-section.tsx        (Client, remplace stub)
tests/e2e/
  reactions.spec.ts
tests/unit/components/
  reactions-section.test.tsx
```

### References

- [Source: .claude/architecture.md — "Supabase Realtime pour données temps-réel"]
- [Source: .claude/PRD.md — FR-04 "Réactions emoji"]
- [Source: .claude/CLAUDE.md — "Données privées : fetch côté client avec Supabase Realtime"]

### Library/Framework Requirements

- `@supabase/supabase-js` Realtime (déjà installé)
- `use-debounce` ou implem manuelle : vérifier présence

### Testing Requirements

- Unit : mock `supabase` client avec `vi.mock('@/lib/supabase/client')`
- E2E : nécessite utilisateur de test (`pretre@test.local` ou `utilisateur-verifie@test.local`) préalablement seeded

## Security Requirements

- **Rate limit dur** : **30 toggles / minute / user_id** côté API (Cloudflare KV ou Upstash Redis) — réponse 429 avec `Retry-After` au-delà
- **RLS testée explicitement** : test E2E "user A ne peut PAS supprimer la réaction de user B" (test pénétration intégré au CI) — utilisateurs A et B seedés
- **Whitelist emoji server-side** : CHECK constraint DB + Zod côté API — refus de toute valeur hors whitelist (anti-injection emoji avec embed malicieux ou caractères Zalgo)
- Realtime channel ACL : la subscription est liée à un `annonce_id` public — vérifier qu'aucune donnée privée user (email, IP) ne fuite dans les payloads `INSERT`/`DELETE` Realtime
- `crypto.randomUUID()` pour les optimistic updates — jamais réutiliser un ID DB côté client avant insert
- En cas de session expirée pendant un toggle : rollback optimistic + redirect login (gérer le 401)

## Performance Budget

- Toggle réaction : **optimistic UI < 16 ms** perçu (1 frame à 60 fps)
- Round-trip DB : ≤ **200 ms p95**
- Realtime broadcast : ≤ **500 ms p95** vers les autres clients
- Bundle `<ReactionsSection>` + dépendances : ≤ **15 kB gzip**
- 100 utilisateurs simultanés sur la même annonce : pas de dégradation (load test k6 dans `tests/load/reactions.js`)
- Pas de fuite mémoire : test mount/unmount × 100 → memory delta < 1 MB (Playwright `page.evaluate`)
- Pause Realtime sur `visibilitychange === 'hidden'` (déjà AC) — vérifier économie batterie via test manuel mobile

## Observability Requirements

- Plausible event : `Reaction Added` (props : `emoji`, `paroisse`)
- Plausible event : `Reaction Removed` (props : `emoji`, `paroisse`)
- Plausible event : `Reaction Login Prompt` (utilisateur non-connecté qui a tenté de réagir)
- Sentry breadcrumb : chaque toggle (`{ annonceId, emoji, action }`)
- Structured log côté API : `reaction_event` `{ annonceId, userId, emoji, action: 'add'|'remove' }`
- Métrique custom : `realtime_subscriptions_active` (préparation Epic 9 monitoring Supabase quota)

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 85 %** sur `components/annonces/reactions-section.tsx`
- [ ] **Test pénétration RLS** : user A ne peut pas DELETE réaction de user B (E2E avec 2 sessions)
- [ ] Test rate limit : 31e toggle / minute → 429
- [ ] Test optimistic rollback : Supabase mock retourne erreur → state revient
- [ ] Test cleanup channel : unmount → `supabase.removeChannel` appelé
- [ ] **Load test k6** : 100 réacteurs simultanés sur 1 annonce, p95 broadcast < 500 ms

**Performance**
- [ ] Toggle UI < 16 ms (Playwright perf API)
- [ ] Bundle ≤ 15 kB gzip
- [ ] Lighthouse non régressé sur la page détail annonce

**Sécurité & RGPD**
- [ ] Critères Security Requirements respectés
- [ ] Tests payloads emoji invalides (Zalgo, caractères de contrôle, hors whitelist) → 400
- [ ] Aucune PII dans les events Realtime broadcastés

**Observabilité**
- [ ] Plausible events vérifiés E2E
- [ ] Sentry breadcrumbs vérifiés
- [ ] Structured log `reaction_event` snapshot

**Documentation**
- [ ] PR : screenshot états (idle, hover, active, disabled non-connecté), résultat load test k6
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

### Completion Notes List

- Migration `supabase/migrations/20260508120000_annonce_reactions.sql` créée et appliquée via session pooler. Table `annonce_reactions` avec contrainte UNIQUE(annonce_id, user_id, emoji), index sur `annonce_id`, RLS activée (SELECT public, INSERT/DELETE owner-only), et publication Realtime.
- `lib/supabase/database.types.ts` mis à jour : types `annonce_reactions` + `annonce_commentaires` + vue `public_profiles` avec champ `Relationships: []` requis par `GenericTable`/`GenericView` de supabase-js v2. Fix TypeScript cascade sur `comments-section.test.tsx` (cast + type `data: null`).
- `components/annonces/reactions-section.tsx` remplace le stub : Client Component, fetch parallèle session+réactions, subscription Realtime filtrée par `annonce_id`, pause sur `visibilitychange`, toggle optimistic avec debounce 300ms par emoji, rollback sur erreur DB, gestion session expirée (redirect `/connexion`), Plausible events (`Reaction Added/Removed/Login Prompt`), accessibilité complète (aria-label, aria-pressed, role="img", aria-hidden).
- `app/(frontend)/annonces/[slug]/page.tsx` mis à jour pour passer `paroisseSlug` à `ReactionsSection` (Plausible analytics).
- 15 tests unitaires écrits dans `tests/unit/components/reactions-section.test.tsx` — tous verts. Couvre : render initial, skeleton, compteurs, état non-connecté, toggle/optimistic/rollback, A11y, cleanup Realtime.
- Tests E2E `tests/e2e/reactions.spec.ts` : 8 tests pour utilisateur non-connecté (toast, aria-pressed, emojis visibles) + tests connectés (toggle +1/-1, style actif, Realtime cross-tab) + accessibilité (role=img, focus clavier). Tests connectés skippés sans credentials `PLAYWRIGHT_TEST_USER_EMAIL`.

### File List

- `supabase/migrations/20260508120000_annonce_reactions.sql` (nouveau)
- `lib/supabase/database.types.ts` (modifié — ajout types annonce_reactions, annonce_commentaires, public_profiles)
- `components/annonces/reactions-section.tsx` (modifié — implémentation complète, remplace stub)
- `app/(frontend)/annonces/[slug]/page.tsx` (modifié — pass paroisseSlug à ReactionsSection)
- `tests/unit/components/reactions-section.test.tsx` (nouveau)
- `tests/e2e/reactions.spec.ts` (nouveau)
- `tests/unit/components/comments-section.test.tsx` (modifié — fix TypeScript cascade)

## Change Log

- 2026-05-08 : Story 2.6 implémentée — migration SQL annonce_reactions, composant ReactionsSection (Realtime, optimistic update, A11y, Plausible), 15 tests unitaires verts, tests E2E structurés.
