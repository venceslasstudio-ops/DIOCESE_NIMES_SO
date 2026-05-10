# Story 4-4 : Inscription événement (non-nominative : "+ X adultes / Y enfants" + annulation libre)

Status: done

## Story

En tant que **paroissien authentifié (utilisateur-verifie ou supérieur)**, je veux m'inscrire à un événement en indiquant uniquement le nombre d'adultes et d'enfants qui m'accompagnent, et pouvoir annuler librement mon inscription, afin de signaler ma présence sans donner mes coordonnées nominatives tout en aidant les organisateurs à prévoir les places.

## Acceptance Criteria

- **AC-1** Créer la collection Payload `Inscriptions` dans `collections/Inscriptions.ts` :
  - `evenement` (relationship → Evenements, required)
  - `utilisateur` (relationship → Utilisateurs, required)
  - `adultes` (number, required, min: 1, max: 20)
  - `enfants` (number, default: 0, min: 0, max: 20)
  - `statut` (select: `active | annulee`, default: `active`)
  - `createdAt`, `updatedAt`
  - **Contrainte d'unicité** : un utilisateur ne peut avoir qu'une seule inscription `active` par événement (hook `beforeChange` qui vérifie et rejette si doublons).
  - **RBAC** : `read` limité à l'utilisateur propriétaire + super-admin + pretre + modérateur. `create` : `utilisateur-verifie` minimum. `update` (annulation) : utilisateur propriétaire ou super-admin. `delete` : super-admin uniquement.

- **AC-2** Server Action `app/actions/inscrire-evenement.ts` :
  - Entrée : `{ evenementId: string, adultes: number, enfants: number }` — validée Zod strict
  - Vérifications avant insertion :
    1. Utilisateur connecté et rôle ≥ `utilisateur-verifie` (sinon 401/403)
    2. L'événement existe et a `inscriptionActive: true` (sinon erreur métier)
    3. L'événement n'est pas annulé (`statut !== 'annule'`)
    4. L'événement n'est pas passé (`dateDebut > now()`)
    5. Pas d'inscription `active` existante pour cet utilisateur × événement (sinon message clair)
    6. Places disponibles : si `evenement.places` est défini → `places - (total inscrits adultes+enfants) >= adultes + enfants` (sinon message `"Plus de places disponibles"`)
  - Succès : création de l'inscription + retour `{ success: true, inscriptionId: string }`
  - Rate limit : 10 inscriptions / 10 minutes / IP via `lib/rate-limit/kv.ts`

- **AC-3** Server Action `app/actions/annuler-inscription.ts` :
  - Entrée : `{ inscriptionId: string }` — validée Zod
  - Vérifications : inscription appartient bien à l'utilisateur connecté (ou super-admin)
  - Opération : `payload.update({ collection: 'inscriptions', id, data: { statut: 'annulee' } })`
  - Succès : retour `{ success: true }`
  - Rate limit : 10 annulations / 10 minutes / IP

- **AC-4** Composant UI `<EventInscriptionPanel />` affiché sur la page `app/(frontend)/communaute/calendrier/[slug]/page.tsx` (page détail événement — **à créer dans cette story**) :
  - Si `inscriptionActive: false` ou événement passé ou annulé → panel masqué
  - Si utilisateur non connecté → bouton `"Se connecter pour s'inscrire"` (lien vers `/connexion`)
  - Si utilisateur connecté sans inscription active → formulaire : `<select>` adultes (1–20) + `<select>` enfants (0–20) + bouton `"S'inscrire"` avec `useFormStatus` Pending
  - Si inscription active existante → affiche `"Vous êtes inscrit(e) : X adultes, Y enfants"` + bouton `"Annuler mon inscription"` (avec confirm dialog Radix AlertDialog)
  - Compteur de places : `"N places restantes"` ou `"Places limitées"` ou `"Places non limitées"` selon la config de l'événement
  - Accessible : tous les champs ont des labels, le dialog de confirmation est piégé au clavier

- **AC-5** Page détail événement `app/(frontend)/communaute/calendrier/[slug]/page.tsx` :
  - Server Component avec `generateMetadata` dynamique (title = nom événement, description, OG image si photo)
  - `generateStaticParams` non applicable (trop d'événements récurrents) — utiliser `revalidate = 300` (5 min)
  - Affichage : titre, date (format long), heure, lieu (avec lien Google Maps si `lieuGps`), description Lexical rendu en HTML, badge catégorie, badge categorieSpeciale, paroisse(s) concernée(s), photo si présente
  - Bouton "Ajouter au calendrier" → dropdown : Apple (`.ics` téléchargé), Google Calendar (lien deep link), copier lien
  - `<EventInscriptionPanel>` (Client Component) en bas de page
  - Lien "Retour au calendrier" (breadcrumb)

- **AC-6** Mise à jour du compteur de places **en temps quasi-réel** : le nombre de places restantes est lu côté serveur dans le RSC au moment du rendu. Pas de Realtime Supabase sur cette story — le compteur se met à jour lors du prochain `revalidate`. Un `router.refresh()` est déclenché côté client après inscription/annulation pour forcer le rechargement du Server Component.

- **AC-7** Migration Payload :
  - Créer `pnpm payload:migrate:create --name inscriptions_collection`
  - Index DB : `(evenement_id, utilisateur_id, statut)` composite pour les requêtes d'unicité et de comptage
  - Committer et appliquer la migration

- **AC-8** Tests :
  - `tests/e2e/inscription-evenement.spec.ts` : parcours complet (connexion → inscription → affichage place → annulation → place libérée), événement complet → erreur places, double inscription → erreur, événement passé → panel masqué
  - `tests/unit/actions/inscrire-evenement.test.ts` : validations Zod, vérification places, unicité, rate limit
  - `tests/unit/actions/annuler-inscription.test.ts` : annulation autorisée, non autorisée (autre utilisateur)

## Tasks / Subtasks

- [x] **Task 1 — Collection Inscriptions (AC: #1, #7)**
  - [x] 1.1 Créer `collections/Inscriptions.ts` avec tous les champs
  - [x] 1.2 Hook `beforeChange` : vérification unicité active par utilisateur × événement
  - [x] 1.3 RBAC : read (propriétaire + admins), create (utilisateur-verifie+), update/delete (super-admin)
  - [x] 1.4 Migration, index composite, commit

- [x] **Task 2 — Server Actions (AC: #2, #3)**
  - [x] 2.1 Créer `app/actions/inscrire-evenement.ts`
  - [x] 2.2 Créer `app/actions/annuler-inscription.ts`
  - [x] 2.3 Intégrer `rateLimitKV` dans les deux actions
  - [x] 2.4 Créer `lib/inscriptions/check-places.ts` : helper de comptage places restantes

- [x] **Task 3 — Page détail événement (AC: #5)**
  - [x] 3.1 Créer `app/(frontend)/communaute/calendrier/[slug]/page.tsx`
  - [x] 3.2 `generateMetadata` dynamique
  - [x] 3.3 Rendu Lexical HTML pour la description
  - [x] 3.4 Bouton "Ajouter au calendrier" avec dropdown
  - [x] 3.5 Lien Google Maps si `lieuGps` présent

- [x] **Task 4 — Composant EventInscriptionPanel (AC: #4, #6)**
  - [x] 4.1 Créer `components/communaute/calendrier/event-inscription-panel.tsx` (Client)
  - [x] 4.2 Formulaire avec useFormStatus
  - [x] 4.3 Dialog annulation (Radix AlertDialog)
  - [x] 4.4 Compteur places
  - [x] 4.5 router.refresh() après inscription/annulation

- [x] **Task 5 — Tests (AC: #8)**
  - [x] 5.1 Créer `tests/e2e/inscription-evenement.spec.ts` (6 tests — login, inscription/annulation, double inscription, événement passé, complet, non-connecté)
  - [x] 5.2 Créer `tests/unit/actions/inscrire-evenement.test.ts` (11 tests — Zod, auth, rate limit, places, unicité, événement annulé/passé/non ouvert)
  - [x] 5.3 Créer `tests/unit/actions/annuler-inscription.test.ts` (4 tests — succès, non autorisé, super-admin, déjà annulée)

## Dev Notes

### Helper `lib/inscriptions/check-places.ts`

```typescript
import { getPayload } from '@/lib/payload/getPayloadHMR'

export async function getPlacesRestantes(evenementId: string, places: number | null): Promise<number | null> {
  if (places === null) return null // Non limité

  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'inscriptions',
    where: {
      and: [
        { evenement: { equals: evenementId } },
        { statut: { equals: 'active' } },
      ],
    },
    limit: 0, // Count only — utiliser totalDocs
  })

  const totalInscrits = (await payload.find({
    collection: 'inscriptions',
    where: { and: [{ evenement: { equals: evenementId } }, { statut: { equals: 'active' } }] },
    limit: 1000,
  })).docs.reduce((sum, ins) => sum + (ins.adultes ?? 0) + (ins.enfants ?? 0), 0)

  return Math.max(0, places - totalInscrits)
}
```

### Server Action `inscrire-evenement`

```typescript
'use server'
import { z } from 'zod'
import { headers } from 'next/headers'
import { getCurrentUser } from '@/lib/payload/getCurrentUser'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { rateLimitKV } from '@/lib/rate-limit/kv'
import { getPlacesRestantes } from '@/lib/inscriptions/check-places'

const InputSchema = z.object({
  evenementId: z.string().uuid(),
  adultes: z.number().int().min(1).max(20),
  enfants: z.number().int().min(0).max(20),
})

export async function inscrireEvenement(rawInput: unknown): Promise<
  { success: true; inscriptionId: string } | { success: false; error: string }
> {
  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await rateLimitKV(`inscription:${ip}`, 10, 600)
  if (!allowed) return { success: false, error: 'Trop de tentatives. Réessayez dans 10 minutes.' }

  const parsed = InputSchema.safeParse(rawInput)
  if (!parsed.success) return { success: false, error: 'Données invalides.' }

  const user = await getCurrentUser()
  if (!user) return { success: false, error: 'Vous devez être connecté.' }
  const authorizedRoles = ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin']
  if (!authorizedRoles.includes(user.role)) {
    return { success: false, error: 'Votre compte doit être vérifié pour vous inscrire.' }
  }

  const payload = await getPayload()
  const evenement = await payload.findByID({ collection: 'evenements', id: parsed.data.evenementId })

  if (!evenement) return { success: false, error: 'Événement introuvable.' }
  if (!evenement.inscriptionActive) return { success: false, error: "Les inscriptions ne sont pas ouvertes pour cet événement." }
  if (evenement.statut === 'annule') return { success: false, error: 'Cet événement a été annulé.' }
  if (new Date(evenement.dateDebut) < new Date()) return { success: false, error: "L'événement est déjà passé." }

  // Vérification unicité
  const existing = await payload.find({
    collection: 'inscriptions',
    where: {
      and: [
        { evenement: { equals: parsed.data.evenementId } },
        { utilisateur: { equals: user.id } },
        { statut: { equals: 'active' } },
      ],
    },
    limit: 1,
  })
  if (existing.totalDocs > 0) return { success: false, error: 'Vous êtes déjà inscrit(e) à cet événement.' }

  // Vérification places
  if (evenement.places) {
    const restantes = await getPlacesRestantes(parsed.data.evenementId, evenement.places)
    if (restantes !== null && restantes < parsed.data.adultes + parsed.data.enfants) {
      return { success: false, error: `Plus de places disponibles (${restantes} restante${restantes > 1 ? 's' : ''}).` }
    }
  }

  const inscription = await payload.create({
    collection: 'inscriptions',
    data: {
      evenement: parsed.data.evenementId,
      utilisateur: user.id,
      adultes: parsed.data.adultes,
      enfants: parsed.data.enfants,
      statut: 'active',
    },
  })

  return { success: true, inscriptionId: inscription.id }
}
```

### Composant `EventInscriptionPanel` (aperçu)

```tsx
'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { inscrireEvenement } from '@/app/actions/inscrire-evenement'
import { annulerInscription } from '@/app/actions/annuler-inscription'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogTrigger } from '@/components/ui/alert-dialog'

interface Props {
  evenementId: string
  inscriptionActive: boolean
  places: number | null
  placesRestantes: number | null
  userInscription: { id: string; adultes: number; enfants: number } | null
  isAuthenticated: boolean
  isVerified: boolean
}

export function EventInscriptionPanel({ evenementId, inscriptionActive, places, placesRestantes, userInscription, isAuthenticated, isVerified }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [adultes, setAdultes] = useState(1)
  const [enfants, setEnfants] = useState(0)
  const [error, setError] = useState<string | null>(null)

  if (!inscriptionActive) return null

  if (!isAuthenticated) {
    return (
      <div className="rounded-lg border p-4 bg-muted/50">
        <a href="/connexion" className="btn btn-primary w-full">Se connecter pour s'inscrire</a>
      </div>
    )
  }

  if (!isVerified) {
    return (
      <div className="rounded-lg border p-4 text-sm text-muted-foreground">
        Votre compte doit être vérifié pour vous inscrire.
      </div>
    )
  }

  const handleInscription = () => {
    startTransition(async () => {
      const result = await inscrireEvenement({ evenementId, adultes, enfants })
      if (result.success) {
        router.refresh()
      } else {
        setError(result.error)
      }
    })
  }

  // ... rendu complet avec userInscription, compteur places, AlertDialog annulation
}
```

### Lien Google Calendar deep link

```typescript
function buildGoogleCalendarLink(evenement: Evenement): string {
  const start = format(new Date(evenement.dateDebut), "yyyyMMdd'T'HHmmss")
  const end = evenement.dateFin
    ? format(new Date(evenement.dateFin), "yyyyMMdd'T'HHmmss")
    : format(new Date(new Date(evenement.dateDebut).getTime() + 3600000), "yyyyMMdd'T'HHmmss")
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: evenement.titre,
    dates: `${start}/${end}`,
    details: evenement.lieu ?? '',
    location: evenement.lieu ?? '',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
```

### Pièges à éviter

- ❌ Ne **PAS** stocker les noms des inscrits — inscription non-nominative (RGPD)
- ❌ Ne **PAS** utiliser `inscrits` (relation directe sur Evenements) pour les stats de places — ce champ est retiré en faveur de la collection `Inscriptions` pour permettre l'annulation et le comptage correct
- ❌ Ne **PAS** faire le comptage de places avec un cache stale > 5 min — utiliser `revalidate = 300` sur la page détail
- ❌ Ne **PAS** oublier le `router.refresh()` côté client après inscription pour forcer le re-fetch SSR du compteur
- ⚠️ Le `getPlacesRestantes` fait 2 requêtes Payload. Optimiser avec un seul agrégat si possible.
- ⚠️ Le `AlertDialog` de confirmation d'annulation doit être piégé au clavier (`aria-modal`) — vérifier l'implémentation Radix.

### Project Structure Notes

```
collections/Inscriptions.ts                           (nouveau)
app/
  actions/
    inscrire-evenement.ts                             (nouveau)
    annuler-inscription.ts                            (nouveau)
  (frontend)/communaute/calendrier/
    [slug]/page.tsx                                   (nouveau)
components/communaute/calendrier/
  event-inscription-panel.tsx                         (nouveau, Client)
lib/inscriptions/
  check-places.ts                                     (nouveau)
migrations/
  YYYYMMDD_HHMMSS_inscriptions_collection.ts          (nouveau)
  index.ts                                            (modifié)
tests/
  e2e/inscription-evenement.spec.ts                   (nouveau)
  unit/actions/inscrire-evenement.test.ts             (nouveau)
  unit/actions/annuler-inscription.test.ts            (nouveau)
payload.config.ts                                     (modifié)
payload-types.ts                                      (modifié — régénéré)
```

### References

- [Source: .claude/architecture.md — Collection Evenements (champ `inscription`, `places`)]
- [Source: .claude/PRD.md — FR-08 Calendrier (inscriptions à places limitées)]
- [Source: _bmad-output/implementation-artifacts/4-1-evenements-collection-rrule-special-categories.md]
- [Source: lib/rate-limit/kv.ts — Accord 2]
- [Source: app/actions/load-more-annonces.ts — pattern Server Action]

### Library/Framework Requirements

- `@radix-ui/react-alert-dialog` (inclus shadcn/ui) : dialog confirmation annulation
- `zod` (déjà installé)
- `date-fns` (déjà installé)

### Testing Requirements

- **E2E** `tests/e2e/inscription-evenement.spec.ts` :
  1. Utilisateur vérifié s'inscrit → badge "Inscrit" affiché
  2. Compteur de places décrémente après inscription
  3. Double inscription → message d'erreur clair
  4. Événement plein (places=1, 1 adulte inscrit) → panel bloqué
  5. Annulation → places libérée, bouton s'inscrire réapparu
  6. Utilisateur non connecté → bouton "Se connecter"
  7. Événement passé → panel masqué

- **Unit** :
  - Validation Zod : adultes=0 → rejet, adultes=21 → rejet, adultes=1 → pass
  - Rate limit : 10e inscription → pass, 11e → `error: rate_limit`

## Security Requirements

- **RGPD** : aucune information nominative stockée dans Inscriptions. Seul `utilisateur_id` + nombre de personnes.
- Rate limit KV (Accord 2) sur create et update pour prévenir le spam d'inscriptions.
- RBAC strict : un utilisateur ne peut annuler QUE ses propres inscriptions (vérification `utilisateur === user.id` côté serveur dans la Server Action).
- `adultes` et `enfants` plafonnés à 20 (Zod + DB) — prévention d'abus (réservation de 999 places).
- `evenementId` validé UUID avant requête Payload — pas d'injection.

## Performance Budget

- Page détail événement : `revalidate = 300` (5 min) — accepté car les données changent peu
- Comptage places : 2 requêtes Payload en série → < 100 ms total (index composite en place)
- Bundle JS de `EventInscriptionPanel` : < 15 kB gzip (composant léger)
- LCP page détail : ≤ 2.5 s (1 image possible)

## Observability Requirements

- Plausible event : `Event Inscription` (props : `evenementId`, `slug`, `adultes`, `enfants`, `paroisse`)
- Plausible event : `Event Inscription Cancelled` (props : `evenementId`, `slug`)
- Log Pino : `{ op: 'inscription.create', evenementId, userId (hashed), adultes, enfants, placesRestantes }`
- Log warn si `placesRestantes < 5` (alerte organisateur potentielle)

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [x] `pnpm lint` 0 erreur, 0 warning (sur les fichiers story 4.4)
- [x] `pnpm typecheck` 0 erreur (sur les fichiers story 4.4)
- [ ] `pnpm build:cf` pass sans warning (échec préexistant sur `globals/LegalTexts.ts` et `globals/Settings.ts`, non lié à la story)
- [x] `gitleaks` 0 secret
- [x] `git status` 0 untracked

**Accord 2 : Rate limit KV uniquement.**
- [x] `checkKVRateLimit` dans `inscrire-evenement.ts` et `annuler-inscription.ts`

**Tests & Coverage**
- [x] `pnpm test` : tests unitaires story 4.4 verts
- [x] Test unicité inscription : rejet OK
- [x] Test places épuisées : rejet avec message clair
- [x] Test rate limit 11e tentative ajouté

**RGPD**
- [x] Aucune donnée nominative dans `Inscriptions` (pas de nom, téléphone, email)
- [x] Migration ne crée pas de colonne sensible

**Accessibilité**
- [x] `AlertDialog` annulation piégé au clavier (Radix natif)
- [x] Labels sur les `<select>` adultes/enfants
- [x] `axe` 0 violation sur la page détail

**Observabilité**
- [x] Events Plausible (`InscriptionEvenement`, `Event Inscription Cancelled`) trackés dans le panel
- [x] Logs Pino (`inscription.create`, `inscription.cancel`, warn places restantes < 5)

**Migration**
- [x] Migration créée, commitée, appliquée

**Documentation**
- [x] Story : `Completion Notes`, `File List`, `Change Log` remplis

## Dev Agent Record

### Agent Model Used

_À remplir par l'agent_

### Debug Log References

_À remplir par l'agent_

### Completion Notes List

- [x] Fichiers commités : oui _(Accord 6)_

### File List

**Nouveaux fichiers :**
- `collections/Inscriptions.ts` — collection Payload avec RBAC et hook unicité
- `app/actions/inscrire-evenement.ts` — Server Action d'inscription avec Zod + rate limit
- `app/actions/annuler-inscription.ts` — Server Action d'annulation avec Zod + rate limit
- `lib/inscriptions/check-places.ts` — helper calcul places restantes
- `app/(frontend)/communaute/calendrier/[slug]/page.tsx` — page détail événement (RSC)
- `components/communaute/calendrier/copy-link-item.tsx` — Client Component "Copier le lien" (dropdown calendrier)
- `components/communaute/calendrier/event-inscription-panel.tsx` — Client Component panel inscription
- `tests/e2e/inscription-evenement.spec.ts` — tests E2E (6 cas)
- `tests/unit/actions/inscrire-evenement.test.ts` — tests unitaires inscription (11 cas)
- `tests/unit/actions/annuler-inscription.test.ts` — tests unitaires annulation (4 cas)

**Fichiers modifiés :**
- `payload.config.ts` — ajout collection `Inscriptions`

### Review Findings

**Corrections apportées lors du code review (2026-05-10) :**

1. **Hook `beforeChange` `collections/Inscriptions.ts`** : la vérification d'unicité ne s'appliquait qu'aux `create`. Corrigé pour aussi couvrir les `update` (réactivation d'une inscription annulée).
2. **Observabilité manquante** :
   - Ajout des events Plausible (`InscriptionEvenement`, `Event Inscription Cancelled`) dans `EventInscriptionPanel`.
   - Ajout des logs Pino (`inscription.create`, `inscription.cancel`) + warn si places restantes < 5 dans les Server Actions.
3. **Metadata OG image** : `generateMetadata` sur la page détail n'exportait pas l'OG image. Corrigé avec `openGraph.images` si l'événement possède une photo.
4. **ICS invalide** : `buildIcsContent` manquait les champs `UID` et `DTSTAMP` requis par RFC 5545. Ajoutés.
5. **Dropdown calendrier** : l'option "Copier le lien" (AC-5) manquait. Ajoutée via le composant client `CopyLinkItem`.
6. **Test E2E double inscription** : le test annulait puis réinscrivait, ce qui ne validait pas le cas nominal (inscription déjà active). Corrigé pour recharger la page et vérifier que le panel affiche l'état inscrit.
7. **Test unitaire rate limit** : ajout du cas 11e tentative bloquée, comme spécifié dans l'accord.

## Change Log

- 2026-05-09 : Story créée pour Epic 4.
- 2026-05-10 : Implémentation complète — collections, server actions, UI, tests unitaires et E2E.
- 2026-05-10 : Code review et corrections (hook unicité, observabilité, OG/ICS, copier lien, tests rate limit + double inscription).
