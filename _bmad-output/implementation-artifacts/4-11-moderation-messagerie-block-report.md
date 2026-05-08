# Story 4-11 : Modération messagerie (signalement, blocage utilisateur)

Status: backlog

## Story

En tant que **paroissien ou modérateur**, je veux pouvoir signaler un message inapproprié ou bloquer un utilisateur qui m'envoie des messages indésirables, afin de garantir un espace de messagerie sûr, respectueux et conforme aux valeurs de la communauté.

## Acceptance Criteria

### Signalement de message

- **AC-1** Bouton "Signaler" (icône `Flag` Lucide) sur chaque message reçu dans le thread (pas sur ses propres messages) :
  - Accessible via un menu contextuel (long press mobile / hover desktop) : `"Supprimer"` (si auteur < 10 min) | `"Signaler"`
  - Click `"Signaler"` → ouverture d'un `<Dialog>` (Radix) avec :
    - Titre : `"Signaler ce message"`
    - Champ texte `"Raison (optionnel)"` — textarea, max 200 chars
    - Bouton `"Confirmer le signalement"` + bouton `"Annuler"`

- **AC-2** Server Action `app/actions/signaler-message.ts` :
  - Entrée Zod : `{ messageId: string (UUID), raison?: string (max 200 chars) }`
  - Vérifications :
    1. Utilisateur authentifié
    2. `messageId` existe et appartient à une conversation dont l'utilisateur est participant
    3. L'utilisateur n'a pas déjà signalé ce message (unicité signalement par message × signaleur)
  - Opération Supabase direct : table `signalements_messages` (créée dans cette story)
  - Après signalement : incrémenter `messages.nb_signalements` (ajout colonne en migration)
  - Si `nb_signalements >= 3` : passer `messages.flagge = true` (visibilité réduite pour les admins)
  - Rate limit : 10 signalements / heure / IP (KV)
  - Retour : `{ success: true }` → afficher `"Message signalé. Merci de votre vigilance."` (toast)

- **AC-3** Table `signalements_messages` — SQL à ajouter dans `scripts/migrations/messagerie_moderation.sql` (même convention que story 4-10 : appliqué via SQL Editor Supabase ou psql Session Pooler, **pas de CLI Supabase**) :

  > **⚠️ MAPPING UUID** — `signaleur_id` référence `auth.users(id)` (Supabase Auth UUID = `utilisateurs.supabase_uid`). La RLS vérifie le rôle Payload via une jointure sur la table `utilisateurs` en cherchant par `supabase_uid = auth.uid()`.

  ```sql
  -- signaleur_id = Supabase Auth UUID (auth.uid())
  CREATE TABLE signalements_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    message_id UUID NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    signaleur_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    raison TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_signalement UNIQUE (message_id, signaleur_id)
  );
  ALTER TABLE messages ADD COLUMN nb_signalements INT DEFAULT 0;
  ALTER TABLE messages ADD COLUMN flagge BOOLEAN DEFAULT false;

  -- RLS : SELECT réservé aux modérateurs
  -- Jointure sur utilisateurs via supabase_uid (champ Payload) pour vérifier le rôle
  ALTER TABLE signalements_messages ENABLE ROW LEVEL SECURITY;
  CREATE POLICY "signalements_select_admin" ON signalements_messages FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM utilisateurs u
        WHERE u.supabase_uid = auth.uid()
          AND u.role IN ('moderateur', 'super-admin', 'pretre')
      )
    );
  CREATE POLICY "signalements_insert_participant" ON signalements_messages FOR INSERT
    WITH CHECK (signaleur_id = auth.uid());
  ```

### Blocage utilisateur

- **AC-4** Bouton `"Bloquer cet utilisateur"` accessible depuis :
  - Le menu `...` (kebab menu) dans le header du thread (`/messagerie/[conversationId]`)
  - La page inbox sur une conversation (swipe left sur mobile ou menu contextuel)

- **AC-5** Server Action `app/actions/bloquer-utilisateur.ts` :
  - Entrée Zod : `{ conversationId: string (UUID) }` — on bloque le participant de la conversation qui n'est pas l'utilisateur courant
  - Vérifications : utilisateur (`payloadUser.supabase_uid`) est participant de la conversation (vérification via requête Supabase avec RLS — la RLS ne retourne la conversation que si l'utilisateur en est participant)
  - Opération : `UPDATE conversations SET blocked_by = <currentSupabaseUid> WHERE id = conversationId`
  - Effet immédiat : l'utilisateur bloqué ne peut plus envoyer de message (vérifié dans `envoyer-message.ts` AC-6 story 4-10)
  - Rate limit : 5 blocages / 24h / IP (KV) — prévenir les abus
  - Confirmation : Dialog `"Bloquer cet utilisateur ? Il ne pourra plus vous envoyer de message. Vous pourrez le débloquer depuis vos paramètres."` (story 6 — stub pour l'instant)
  - Retour : `{ success: true }` → redirect vers `/messagerie` avec toast `"Utilisateur bloqué."`

- **AC-6** Server Action `app/actions/debloquer-utilisateur.ts` :
  - Entrée : `{ conversationId: string }`
  - Vérification : `blocked_by = auth.uid()` (seul celui qui a bloqué peut débloquer)
  - Opération : `UPDATE conversations SET blocked_by = NULL`
  - Retour : `{ success: true }`
  - Cette action est exposée dans la story 6 (paramètres) — créer maintenant pour être disponible

- **AC-7** UI feedback blocage dans le thread :
  - Si `conversation.blocked_by IS NOT NULL` ET `blocked_by = currentUserId` : banner en haut `"Vous avez bloqué cet utilisateur. Il ne peut plus vous répondre."` + bouton `"Débloquer"` (appelle `debloquer-utilisateur`)
  - Si `blocked_by = otherUserId` : banner `"Vous ne pouvez plus envoyer de message à cet utilisateur."` + formulaire d'envoi désactivé
  - Le chargement de la conversation reste possible (l'historique est visible)

### Tableau de modération messagerie

- **AC-8** Dashboard de modération admin `app/(payload)/admin/moderation-messagerie/page.tsx` (Next.js page dans l'admin Payload, protégée par rôle `moderateur` ou supérieur) :
  - Liste des messages flaggés (`flagge = true`) : preview du contenu (tronqué 100 chars), date, nb signalements, paroisse des deux participants
  - Actions : `"Supprimer le message"` (soft delete), `"Ignorer le signalement"` (passe `flagge = false`, reset `nb_signalements = 0`)
  - Pagination simple (offset, 20 par page)
  - Filtre : messages ouverts seulement (non traités)
  - Accès : rôle `moderateur` ou supérieur

- **AC-9** Server Action `app/actions/traiter-signalement.ts` :
  - Entrée : `{ action: 'supprimer' | 'ignorer', messageId: string }`
  - Vérification rôle : `moderateur` ou supérieur
  - `'supprimer'` : `UPDATE messages SET deleted_at = NOW(), flagge = false`
  - `'ignorer'` : `UPDATE messages SET flagge = false, nb_signalements = 0`
  - Log Pino : `{ op: 'moderation.message', action, messageId, moderateurId (hash) }`

- **AC-10** Fichier SQL `scripts/migrations/messagerie_moderation.sql` (même convention que story 4-10, appliqué via SQL Editor ou psql) :
  - Table `signalements_messages` avec FK sur `auth.users(id)` (AC-3)
  - Colonnes `nb_signalements` et `flagge` sur `messages`
  - Committer dans le repo + appliquer en base + documenter dans `docs/setup-db.md`

- **AC-11** Tests :
  - `tests/e2e/messagerie-moderation.spec.ts` : signaler message, banner blocage, déblocage, formulaire désactivé si bloqué
  - `tests/unit/actions/signaler-message.test.ts` : unicité signalement, seuil 3 → flagge, rate limit
  - `tests/unit/actions/bloquer-utilisateur.test.ts` : blocage OK, déjà bloqué → erreur, auto-blocage impossible

## Tasks / Subtasks

- [ ] **Task 1 — Migration SQL modération (AC: #3, #10)**
  - [ ] 1.1 Créer `supabase/migrations/YYYYMMDD_messagerie_moderation.sql`
  - [ ] 1.2 Table `signalements_messages` + RLS
  - [ ] 1.3 Colonnes `nb_signalements` + `flagge` sur `messages`
  - [ ] 1.4 Appliquer et committer

- [ ] **Task 2 — Signalement (AC: #1, #2)**
  - [ ] 2.1 Ajouter menu contextuel sur `message-bubble.tsx` (story 4-10)
  - [ ] 2.2 Dialog de signalement (Radix Dialog)
  - [ ] 2.3 Créer `app/actions/signaler-message.ts`
  - [ ] 2.4 Rate limit KV 10/h

- [ ] **Task 3 — Blocage (AC: #4, #5, #6, #7)**
  - [ ] 3.1 Ajouter menu kebab dans le header du thread
  - [ ] 3.2 Dialog confirmation blocage
  - [ ] 3.3 Créer `app/actions/bloquer-utilisateur.ts`
  - [ ] 3.4 Créer `app/actions/debloquer-utilisateur.ts`
  - [ ] 3.5 UI feedback banners dans le thread (story 4-10 composants à modifier)
  - [ ] 3.6 Désactiver le formulaire si conversation bloquée

- [ ] **Task 4 — Dashboard modération (AC: #8, #9)**
  - [ ] 4.1 Créer `app/(payload)/admin/moderation-messagerie/page.tsx`
  - [ ] 4.2 Requête Supabase messages flaggés
  - [ ] 4.3 Créer `app/actions/traiter-signalement.ts`
  - [ ] 4.4 Pagination + filtres admin

- [ ] **Task 5 — Tests (AC: #11)**
  - [ ] 5.1 `tests/e2e/messagerie-moderation.spec.ts`
  - [ ] 5.2 `tests/unit/actions/signaler-message.test.ts`
  - [ ] 5.3 `tests/unit/actions/bloquer-utilisateur.test.ts`

## Dev Notes

### UI menu contextuel sur message-bubble

```tsx
// Dans message-bubble.tsx (Client Component)
// Ajouter sur les messages des autres (pas les siens) :
<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <button aria-label="Options du message" className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded-full hover:bg-muted">
      <MoreHorizontal size={14} />
    </button>
  </DropdownMenuTrigger>
  <DropdownMenuContent>
    <DropdownMenuItem onClick={() => setSignalDialogOpen(true)}>
      <Flag size={14} className="mr-2 text-destructive" />
      Signaler ce message
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>

{/* Dialog signalement */}
<Dialog open={signalDialogOpen} onOpenChange={setSignalDialogOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Signaler ce message</DialogTitle>
      <DialogDescription>Ce message sera examiné par un modérateur.</DialogDescription>
    </DialogHeader>
    <Textarea placeholder="Raison (optionnel)" maxLength={200} value={raison} onChange={e => setRaison(e.target.value)} />
    <DialogFooter>
      <Button variant="outline" onClick={() => setSignalDialogOpen(false)}>Annuler</Button>
      <Button variant="destructive" onClick={handleSignalement} disabled={isPending}>
        {isPending ? 'Envoi...' : 'Confirmer le signalement'}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

### Server Action `bloquer-utilisateur`

```typescript
'use server'
import { z } from 'zod'
import { headers } from 'next/headers'
import { createServerClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/payload/getCurrentUser'
import { rateLimitKV } from '@/lib/rate-limit/kv'
import { redirect } from 'next/navigation'

const InputSchema = z.object({ conversationId: z.string().uuid() })

export async function bloquerUtilisateur(rawInput: unknown): Promise<{ success: false; error: string } | never> {
  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Non authentifié.' }

  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await rateLimitKV(`blocage:${ip}`, 5, 86400) // 5/24h
  if (!allowed) return { success: false, error: 'Trop de blocages. Réessayez demain.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const supabase = createServerClient()

  // Vérifier participation
  const { data: conv } = await supabase
    .from('conversations')
    .select('id, participant_1_id, participant_2_id, blocked_by')
    .eq('id', parsed.data.conversationId)
    .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
    .maybeSingle()

  if (!conv) return { success: false, error: 'Conversation introuvable.' }
  if (conv.blocked_by) return { success: false, error: 'Cette conversation est déjà bloquée.' }

  await supabase.from('conversations').update({ blocked_by: user.id }).eq('id', conv.id)

  redirect('/messagerie?blocked=1')
}
```

### Dashboard modération admin

```typescript
// app/(payload)/admin/moderation-messagerie/page.tsx
// Page Next.js protégée dans l'admin Payload
// Pas de Payload CMS collection pour les messages — requête Supabase directe

import { getCurrentUser } from '@/lib/payload/getCurrentUser'
import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function ModerationMessagierPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await getCurrentUser()
  if (!user || !['moderateur', 'pretre', 'super-admin'].includes(user.role)) {
    redirect('/admin')
  }

  const params = await searchParams
  const page = parseInt(params.page ?? '1', 10)
  const supabase = createServerClient()

  const { data: messages } = await supabase
    .from('messages')
    .select('id, content, created_at, nb_signalements, conversation_id, sender_id')
    .eq('flagge', true)
    .is('deleted_at', null)
    .order('nb_signalements', { ascending: false })
    .range((page - 1) * 20, page * 20 - 1)

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Modération — Messages signalés</h1>
      {/* Liste des messages avec actions Supprimer / Ignorer */}
    </div>
  )
}
```

### Pièges à éviter

- ❌ Ne **PAS** supprimer physiquement les messages signalés — soft delete uniquement
- ❌ Ne **PAS** exposer l'identité du signaleur à l'utilisateur signalé (ni dans l'UI ni dans les logs exposés)
- ❌ Ne **PAS** utiliser `payloadUser.id` (UUID Payload) dans les opérations Supabase — toujours `payloadUser.supabase_uid`
- ❌ Ne **PAS** référencer `utilisateurs(id)` dans la FK de `signalements_messages` — utiliser `auth.users(id)`
- ❌ Ne **PAS** utiliser la CLI Supabase — appliquer via SQL Editor ou psql sur Session Pooler
- ❌ Ne **PAS** permettre le blocage de soi-même (`participant_1 = participant_2` impossible grâce à la contrainte DB, mais vérifier côté serveur que `currentSupabaseUid ≠ otherParticipantId`)
- ❌ Ne **PAS** oublier le rate limit KV sur le signalement (Accord 2)
- ⚠️ La RLS `signalements_select_admin` joint la table `utilisateurs` via `supabase_uid` — vérifier que la colonne `supabase_uid` est bien indexée dans `utilisateurs` (normalement fait story 1.4)
- ⚠️ Le champ `blocked_by` dans `conversations` est visible par les deux participants via RLS — c'est intentionnel (chacun doit voir l'état de blocage)
- ⚠️ La page admin dans `(payload)/admin/` ne bénéficie pas du layout Payload automatiquement — utiliser le layout admin Payload existant ou créer une page standalone sécurisée

### Project Structure Notes

```
supabase/migrations/
  YYYYMMDD_messagerie_moderation.sql         (nouveau)
app/
  actions/
    signaler-message.ts                      (nouveau)
    bloquer-utilisateur.ts                   (nouveau)
    debloquer-utilisateur.ts                 (nouveau)
    traiter-signalement.ts                   (nouveau)
  (payload)/admin/moderation-messagerie/
    page.tsx                                 (nouveau)
components/messagerie/
  message-bubble.tsx                         (modifié — menu contextuel + dialog signalement)
  message-thread.tsx                         (modifié — banner blocage)
  message-form.tsx                           (modifié — désactiver si bloqué)
tests/
  e2e/messagerie-moderation.spec.ts          (nouveau)
  unit/actions/signaler-message.test.ts      (nouveau)
  unit/actions/bloquer-utilisateur.test.ts   (nouveau)
```

### References

- [Source: _bmad-output/implementation-artifacts/4-10-messagerie-privee-async-realtime.md — tables conversations/messages]
- [Source: _bmad-output/implementation-artifacts/2-8-signalement-ticket-moderation.md — pattern signalement]
- [Source: .claude/PRD.md — FR-11 Messagerie (modération), FR-17 Modération]

### Library/Framework Requirements

- `@radix-ui/react-dialog` (shadcn/ui) : dialog signalement + blocage
- `@radix-ui/react-dropdown-menu` (shadcn/ui) : menu contextuel
- `lucide-react` : Flag, MoreHorizontal, Ban, ShieldOff
- `@supabase/supabase-js` : requêtes Supabase directes

### Testing Requirements

- **E2E** `tests/e2e/messagerie-moderation.spec.ts` :
  1. Bouton "Signaler" visible sur messages reçus (pas les siens)
  2. Dialog signalement s'ouvre, confirmation → toast "Message signalé"
  3. Menu blocage accessible dans le header thread
  4. Blocage → redirect inbox + toast, banner dans thread
  5. Formulaire envoi désactivé si blocage par l'autre
  6. Déblocage → formulaire réactivé
  7. Route admin modération accessible pour modérateur

- **Unit** :
  1. Signalement même message deux fois → unicité (error DB 23505 géré)
  2. 3 signalements → `flagge = true`
  3. Rate limit 10/h signalement → 11e → erreur
  4. Blocage soi-même → erreur (`participant_1 = participant_2`)
  5. `traiter-signalement` : utilisateur non-modérateur → 403

## Security Requirements

- RLS sur `signalements_messages` : `INSERT` par le signaleur uniquement, `SELECT` par les admins/modérateurs.
- Identité du signaleur jamais exposée à l'utilisateur signalé.
- Rate limit KV sur tous les actions de modération (Accord 2).
- Dashboard modération : vérification rôle `moderateur+` côté serveur (double vérification : layout ET action).
- `traiter-signalement` vérifie le rôle avant toute opération DB.

## Performance Budget

- Dashboard modération : pagination 20 éléments, requête Supabase < 100 ms
- Signalement : opération Supabase < 50 ms (insert simple + update atomique)
- Blocage : update `conversations` < 50 ms
- Pas d'impact sur les performances du thread (chargement asynchrone)

## Observability Requirements

- Log Pino `info` : `{ op: 'moderation.signalement', messageId, signaleurHash, nbSignalements, flagge }`
- Log Pino `info` : `{ op: 'moderation.blocage', conversationId, blockerHash }`
- Log Pino `info` : `{ op: 'moderation.traitement', action, messageId, moderateurHash }`
- Log Pino `warn` : si `nb_signalements > 5` sur le même message (cas grave)

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Accord 2 : Rate limit KV.**
- [ ] `signaler-message.ts` : 10/h KV
- [ ] `bloquer-utilisateur.ts` : 5/24h KV

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] `pnpm test:e2e` 7 cas verts
- [ ] Test unicité signalement vérifié
- [ ] Test seuil 3 → flagge vérifié
- [ ] Test non-modérateur → 403 sur dashboard

**Sécurité**
- [ ] RLS `signalements_messages` vérifiée
- [ ] Identité signaleur non exposée en front
- [ ] Dashboard modération inaccessible aux utilisateurs ordinaires

**Migration SQL**
- [ ] `scripts/migrations/messagerie_moderation.sql` commité
- [ ] FK `signaleur_id` référence `auth.users(id)` (pas `utilisateurs.id`) — vérifiable dans Dashboard
- [ ] Appliquée via SQL Editor Supabase ou psql Session Pooler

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
