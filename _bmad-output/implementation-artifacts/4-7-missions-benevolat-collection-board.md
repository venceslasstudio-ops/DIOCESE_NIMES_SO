# Story 4-7 : Collection Missions (bénévolat) + tableau missions + prise de mission

Status: backlog

## Story

En tant que **paroissien authentifié**, je veux consulter le tableau des missions de bénévolat disponibles dans ma paroisse, me porter volontaire d'un clic et suivre mes engagements, afin de contribuer concrètement à la vie paroissiale sans avoir besoin de contacter l'organisation manuellement.

## Acceptance Criteria

- **AC-1** Créer la collection Payload `Missions` dans `collections/Missions.ts` :
  - `titre` (text, required, max 100)
  - `slug` (text, unique, auto-généré)
  - `description` (richText Lexical — features : bold, italic, unorderedList, link)
  - `paroisse` (relationship → Paroisses, required)
  - `categoriemission` (select, required) : `eucharistie-malades | nettoyage | accueil | animation-liturgique | jardinage | aide-administrative | transport | animation-enfants | kermesse | informatique | autre`
  - `competences` (array de text, nullable, max 5 tags) — ex: `["Permis B", "Disponible weekend"]`
  - `urgence` (select: `normale | urgente`, default: `normale`) — les missions urgentes sont mises en avant
  - `dateDebut` (date, nullable) — si mission ponctuelle
  - `dateFin` (date, nullable) — si mission avec deadline
  - `nbVolontairesMin` (number, nullable, min 1) — nombre de volontaires nécessaires
  - `nbVolontairesMax` (number, nullable) — plafond volontaires
  - `statut` (select: `ouverte | pourvue | annulee | terminee`, default: `ouverte`)
  - `volontaires` (relationship[] → Utilisateurs, hidden in admin list) — liste des volontaires inscrits. Pas de publication directe de cette liste en front (RGPD).
  - `contactNom` (text, nullable) — contact interne pour l'organisateur
  - `createdAt`, `updatedAt`
  - Payload drafts activé

- **AC-2** RBAC Missions :
  - `read` : missions ouvertes/pourvues publiées → publiques (anonymes). Statut `annulee/terminee` : admin uniquement.
  - `create` : super-admin, pretre, contributeur (limité à sa paroisse)
  - `update` : idem create (contributeur limité à sa paroisse)
  - `delete` : super-admin uniquement
  - `read` champ `volontaires` : super-admin, pretre, contributeur de la paroisse uniquement. Pas de lecture par les utilisateurs eux-mêmes de la liste complète.

- **AC-3** Page `app/(frontend)/communaute/benevolat/page.tsx` (Server Component, `revalidate = 1800`) :
  - `generateMetadata` : `"Bénévolat — Missions paroissiales de Nîmes Sud-Ouest"`
  - Filtre paroisse via `searchParams.paroisse`, filtre statut via `searchParams.statut` (`toutes | ouverte | urgente`), filtre catégorie
  - Requête : missions `statut IN ('ouverte', 'pourvue')`, triées : urgentes d'abord, puis par `dateDebut ASC NULLS LAST, createdAt DESC`
  - Carte mission `<MissionCard />` : titre, paroisse, catégorie badge, urgence badge (rouge si `urgente`), compétences (chips), places restantes (`nbVolontairesMin - count(volontaires)` si renseigné), date (si ponctuelle), statut visuel, bouton CTA
  - `<MissionCardSkeleton>` dans `<Suspense>` boundary
  - État vide : illustration + message

- **AC-4** Server Action `app/actions/prendre-mission.ts` :
  - Entrée : `{ missionId: string }` (Zod)
  - Vérifications :
    1. Utilisateur connecté, rôle ≥ `utilisateur-verifie`
    2. Mission `statut === 'ouverte'`
    3. Utilisateur pas déjà volontaire (vérification dans `volontaires[]`)
    4. Pas de dépassement `nbVolontairesMax` si défini
  - Opération : `payload.update({ collection: 'missions', id: missionId, data: { volontaires: [...existing, userId] } })`
  - Si `count(volontaires) >= nbVolontairesMin` après ajout : passer `statut: 'pourvue'` automatiquement
  - Rate limit : 5 prises de mission / 10 minutes / IP (via `lib/rate-limit/kv.ts`)
  - Retour : `{ success: true, statut: 'ouverte' | 'pourvue' }` ou `{ success: false, error: string }`

- **AC-5** Server Action `app/actions/retirer-mission.ts` :
  - Entrée : `{ missionId: string }` (Zod)
  - Vérifications : utilisateur est dans `volontaires[]`
  - Opération : retirer l'userId de la liste, si statut `pourvue` et count < nbVolontairesMin → repasser à `ouverte`
  - Rate limit : 5 retraits / 10 minutes / IP

- **AC-6** Composant `<MissionCta />` (Client Component) sur la carte et sur la page détail mission :
  - Non connecté → `"Se connecter pour s'engager"`
  - Connecté non-vérifié → `"Compte à vérifier pour participer"`
  - Connecté vérifié, mission ouverte, pas volontaire → bouton `"Je veux aider"` avec useTransition + spinner
  - Connecté vérifié, déjà volontaire → `"Je suis volontaire ✓"` + bouton `"Me retirer"` (AlertDialog)
  - Mission pourvue → `"Mission pourvue"` (disabled)
  - Mission annulée/terminée → badge visible mais CTA masqué

- **AC-7** Page détail mission `app/(frontend)/communaute/benevolat/[slug]/page.tsx` (Server Component, `revalidate = 300`, `generateStaticParams`) :
  - Titre, paroisse, description complète Lexical → HTML sanitisé, compétences, dates, contact organisateur (masqué si non connecté), CTA `<MissionCta>`
  - Section "Personnes engagées" : afficher **uniquement le nombre** (pas les noms) — RGPD
  - 404 si mission non trouvée, annulée ou terminée
  - `generateMetadata` dynamique

- **AC-8** Migration Payload + seed :
  - `pnpm payload:migrate:create --name missions_collection`
  - Index : `statut`, `paroisse`, `urgence`, `date_debut`
  - Seed 3 missions (1 urgente, 1 normale ouverte, 1 pourvue) via `scripts/seed-missions.ts`
  - Committer et appliquer

- **AC-9** Tests :
  - `tests/e2e/benevolat.spec.ts` : page liste charge, filtre urgence, prise de mission (mock auth), retrait, mission pourvue → CTA désactivé
  - `tests/unit/actions/prendre-mission.test.ts` : validations, unicité volontaire, max volontaires, transition statut `ouverte → pourvue`
  - `tests/unit/collections/missions.test.ts` : RBAC, auto-slug

## Tasks / Subtasks

- [ ] **Task 1 — Collection Missions (AC: #1, #2, #8)**
  - [ ] 1.1 Créer `collections/Missions.ts`
  - [ ] 1.2 Hook `beforeValidate` : auto-slug + validation `dateFin ≥ dateDebut`
  - [ ] 1.3 RBAC avec accès conditionnel champ `volontaires`
  - [ ] 1.4 Migration + index + seed

- [ ] **Task 2 — Page liste bénévolat (AC: #3)**
  - [ ] 2.1 Créer `app/(frontend)/communaute/benevolat/page.tsx`
  - [ ] 2.2 Filtres paroisse + statut + catégorie (Suspense boundaries)
  - [ ] 2.3 Créer `components/communaute/benevolat/mission-card.tsx`
  - [ ] 2.4 Créer `components/communaute/benevolat/mission-card-skeleton.tsx`
  - [ ] 2.5 Tri urgence-first puis dateDebut

- [ ] **Task 3 — Server Actions (AC: #4, #5)**
  - [ ] 3.1 Créer `app/actions/prendre-mission.ts`
  - [ ] 3.2 Créer `app/actions/retirer-mission.ts`
  - [ ] 3.3 Logic transition statut automatique `ouverte → pourvue`
  - [ ] 3.4 Rate limit KV sur les deux actions

- [ ] **Task 4 — Composant MissionCta (AC: #6)**
  - [ ] 4.1 Créer `components/communaute/benevolat/mission-cta.tsx` (Client)
  - [ ] 4.2 AlertDialog pour retrait
  - [ ] 4.3 router.refresh() après action

- [ ] **Task 5 — Page détail mission (AC: #7)**
  - [ ] 5.1 Créer `app/(frontend)/communaute/benevolat/[slug]/page.tsx`
  - [ ] 5.2 `generateStaticParams` + `generateMetadata`
  - [ ] 5.3 Description Lexical → HTML sanitisé
  - [ ] 5.4 Nombre de volontaires (anonymisé)

- [ ] **Task 6 — Tests (AC: #9)**
  - [ ] 6.1 `tests/e2e/benevolat.spec.ts`
  - [ ] 6.2 `tests/unit/actions/prendre-mission.test.ts`
  - [ ] 6.3 `tests/unit/collections/missions.test.ts`

## Dev Notes

### Transition automatique statut `ouverte → pourvue`

```typescript
// Dans prendre-mission.ts, après ajout volontaire
const updatedMission = await payload.findByID({ collection: 'missions', id: missionId })
const nbVolontaires = Array.isArray(updatedMission.volontaires) ? updatedMission.volontaires.length : 0

if (updatedMission.nbVolontairesMin && nbVolontaires >= updatedMission.nbVolontairesMin) {
  await payload.update({
    collection: 'missions',
    id: missionId,
    data: { statut: 'pourvue' },
  })
  return { success: true, statut: 'pourvue' as const }
}
return { success: true, statut: 'ouverte' as const }
```

### Affichage places restantes (anonyme, sans exposer les volontaires)

```typescript
// lib/missions/count-volontaires.ts
export async function countVolontaires(missionId: string): Promise<number> {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'missions',
    where: { id: { equals: missionId } },
    select: { volontaires: true },
    limit: 1,
    depth: 0,
  })
  return Array.isArray(docs[0]?.volontaires) ? docs[0].volontaires.length : 0
}

// Sur la page : afficher uniquement le nombre, pas les IDs
const nbEngages = await countVolontaires(mission.id)
const placesRestantes = mission.nbVolontairesMin ? Math.max(0, mission.nbVolontairesMin - nbEngages) : null
```

### Carte mission urgente

```tsx
<article className={cn(
  'rounded-xl border p-4 bg-card hover:shadow-md transition-shadow',
  mission.urgence === 'urgente' && 'border-destructive border-2',
)}>
  {mission.urgence === 'urgente' && (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-destructive mb-2">
      <AlertCircle size={12} />URGENT
    </span>
  )}
  {/* ... */}
</article>
```

### Pièges à éviter

- ❌ Ne **PAS** exposer la liste des volontaires (noms/IDs) en front public — RGPD
- ❌ Ne **PAS** faire le comptage de volontaires dans le front en fetchant tous les IDs — utiliser un helper dédié
- ❌ Ne **PAS** oublier la transition automatique de statut `ouverte → pourvue`
- ❌ Ne **PAS** permettre à un même utilisateur d'être ajouté deux fois dans `volontaires[]`
- ⚠️ Le champ `volontaires` est une relation many-to-many — la mise à jour Payload doit passer la liste complète IDs (pas d'opérateur `push`). Toujours lire la liste courante avant update.

### Project Structure Notes

```
collections/Missions.ts                              (nouveau)
hooks/autoSlugMission.ts                             (nouveau)
app/(frontend)/communaute/benevolat/
  page.tsx                                           (nouveau)
  [slug]/page.tsx                                    (nouveau)
app/actions/
  prendre-mission.ts                                 (nouveau)
  retirer-mission.ts                                 (nouveau)
components/communaute/benevolat/
  mission-card.tsx                                   (nouveau)
  mission-card-skeleton.tsx                          (nouveau)
  mission-cta.tsx                                    (nouveau, Client)
  missions-filter.tsx                                (nouveau, Client, Suspense)
  empty-benevolat.tsx                                (nouveau)
lib/missions/
  count-volontaires.ts                               (nouveau)
scripts/seed-missions.ts                             (nouveau)
migrations/YYYYMMDD_missions_collection.ts           (nouveau)
tests/
  e2e/benevolat.spec.ts                              (nouveau)
  unit/actions/prendre-mission.test.ts               (nouveau)
  unit/collections/missions.test.ts                  (nouveau)
```

### References

- [Source: .claude/architecture.md — Collection Missions]
- [Source: .claude/PRD.md — FR-10 Bénévolat]
- [Source: _bmad-output/implementation-artifacts/4-4-event-registration-non-nominative-cancel.md — pattern Server Action]

### Library/Framework Requirements

- `sanitize-html` (story 4-6)
- `lucide-react` : AlertCircle, CheckCircle, Users, Calendar
- `@radix-ui/react-alert-dialog` (inclus shadcn/ui)

### Testing Requirements

- **E2E** `tests/e2e/benevolat.spec.ts` :
  1. Page `/communaute/benevolat` charge
  2. Badge URGENT visible sur mission urgente
  3. Filtre `urgente` → seules missions urgentes
  4. Prise de mission (mock auth utilisateur-verifie) → bouton "Je suis volontaire"
  5. Retrait → bouton "Je veux aider" de retour
  6. Mission pourvue → CTA désactivé
  7. Non connecté → "Se connecter pour s'engager"

- **Unit** `tests/unit/actions/prendre-mission.test.ts` :
  1. Utilisateur non vérifié → `error: 'non autorisé'`
  2. Mission `pourvue` → `error: 'mission pourvue'`
  3. Déjà volontaire → `error: 'déjà inscrit'`
  4. nbVolontairesMax atteint → `error: 'complet'`
  5. Ajout normal → `{ success: true, statut: 'ouverte' }`
  6. Ajout atteignant nbVolontairesMin → `{ success: true, statut: 'pourvue' }`

## Security Requirements

- **RGPD** : la liste des volontaires n'est jamais transmise au front public. Seul le nombre est affiché.
- Rate limit KV sur `prendre-mission` et `retirer-mission` (Accord 2).
- Vérification server-side que l'utilisateur est dans la liste avant retrait (défense contre manipulation).
- `sanitize-html` sur la description Lexical (leçon retro Epic 3).

## Performance Budget

- Page liste bénévolat : `revalidate = 1800` (30 min — missions changent peu)
- Page détail : `revalidate = 300` (5 min — statut volontaires peut changer)
- `generateStaticParams` : pages détail générées statiquement
- LCP ≤ 2.5 s mobile

## Observability Requirements

- Plausible : `Mission Prise` (props : `missionId`, `categorie`, `paroisse`, `urgence`)
- Plausible : `Mission Retrait` (props : `missionId`)
- Log Pino : `{ op: 'mission.prise', missionId, userId (hash), nouveauStatut }`
- Log info si mission passe `pourvue` automatiquement

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Accord 2 : Rate limit KV.**
- [ ] `rateLimitKV` dans `prendre-mission.ts` et `retirer-mission.ts`

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] `pnpm test:e2e` 7 cas verts
- [ ] Transition statut `ouverte → pourvue` vérifiée en unit test

**RGPD**
- [ ] Liste volontaires jamais exposée en front (E2E vérifié)
- [ ] Contact organisateur masqué si non connecté

**Migration**
- [ ] Migration créée, commitée, appliquée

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
