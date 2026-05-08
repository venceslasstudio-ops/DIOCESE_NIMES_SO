# Story 4-9 : Petites annonces entre paroissiens (catégorie séparée + modération renforcée)

Status: backlog

## Story

En tant que **paroissien vérifié**, je veux publier et consulter des petites annonces entre paroissiens (don d'objets, covoiturage, aide ponctuelle, colocation temporaire…) dans un espace distinct des annonces éditoriales, avec une modération renforcée et une date d'expiration obligatoire, afin de faciliter l'entraide communautaire dans un cadre sécurisé et modéré.

## Acceptance Criteria

- **AC-1** Créer la collection Payload `PetitesAnnonces` dans `collections/PetitesAnnonces.ts`, **distincte** de la collection `Annonces` éditoriale :
  - `titre` (text, required, max 80 caractères)
  - `slug` (text, unique, auto-généré)
  - `description` (textarea / text, required, max 500 caractères — **pas de richText** pour les petites annonces utilisateur : anti-XSS, modération plus simple)
  - `categorie` (select, required) : `don | vente | recherche | service | covoiturage | colocation-temporaire | aide-bricolage | autre`
  - `prix` (number, nullable, min 0) — `0` = gratuit, `null` = prix non indiqué
  - `paroisse` (relationship → Paroisses, required — la paroisse du paroissien)
  - `auteur` (relationship → Utilisateurs, required, admin-only en lecture)
  - `image` (relationship → Medias, nullable — 1 photo max, MIME : image/jpeg, image/png, image/webp, max 5 Mo)
  - `dateExpiration` (date, required) — obligatoire, max 30 jours depuis `datePublication`
  - `datePublication` (date, auto) — date de publication effective
  - `statut` (select) : `en_attente | publiee | rejetee | expiree | retiree_auteur | retiree_moderation`
  - `raisonRejet` (text, nullable, admin-only) — visible par l'auteur uniquement
  - `nbSignalements` (number, default: 0, admin-only)
  - `premiereAnnonce` (checkbox, default: false, admin-only) — si c'est la première annonce de l'auteur → pré-modération obligatoire
  - `createdAt`, `updatedAt`
  - **Pas de drafts Payload** — workflow de statut custom

- **AC-2** Règles de modération renforcée :
  - **Tout nouvel utilisateur** (première petite annonce) : statut → `en_attente`, modération manuelle obligatoire
  - **Utilisateur ayant déjà une annonce publiée** (flag KV `pa_trusted:<userId>` présent) : statut → `publiee` directement avec filtre badwords. Si badwords détectés → `en_attente` quand même.
  - Filtre badwords : réutiliser `lib/moderation/badwords.ts` (story 2-9) sur `titre + description`. Si match → `statut: en_attente` + flag `badwordDetected: true` dans les données admin.
  - Hook `beforeChange` : validation `dateExpiration` ≤ `datePublication + 30 jours`.
  - Un utilisateur peut avoir au maximum 3 annonces `publiee` simultanées (vérifier dans `beforeChange`).

- **AC-3** RBAC PetitesAnnonces :
  - `read` : `publiee` et non expirée → public. `en_attente`, `rejetee`, `retiree_*` → admin uniquement.
  - `create` : `utilisateur-verifie` minimum
  - `update` : auteur propriétaire (champs : titre, description, image uniquement — pas de statut) OU super-admin/modérateur (tous champs)
  - `delete` : auteur propriétaire (→ passe à `retiree_auteur`, pas suppression physique) OU super-admin

- **AC-4** Expiration automatique — route `app/api/crons/expire-petites-annonces/route.ts` (GET) sécurisée par header `Authorization: Bearer CRON_SECRET` :
  - Cherche les `PetitesAnnonces` avec `statut === 'publiee' && dateExpiration < now()`
  - Les passe en `expiree` (batch de 100 max)
  - Testable manuellement en dev via `curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/crons/expire-petites-annonces`
  - **Déclenchement automatique** configuré via **Cloudflare Pages Cron Trigger** (voir Dev Notes "Configuration Cron Cloudflare" pour la procédure exacte). Cadence : quotidien à 03h00 UTC.

- **AC-5** Page `app/(frontend)/communaute/annonces/page.tsx` (Server Component, `revalidate = 300`) :
  - **Titre** : `"Petites Annonces — Entre paroissiens"` (distinct du feed éditorial)
  - Filtre paroisse + filtre catégorie (chips)
  - Tri : `datePublication DESC`
  - Pagination cursor-based (12 items, "Charger plus" — même pattern que story 2-4)
  - Carte `<PetiteAnnonceCard />` : titre (line-clamp-2), catégorie badge, paroisse pastille, prix (ou "Gratuit" ou "Prix à convenir"), date relative, photo (si présente), bouton "Contacter" → ouvre la messagerie privée (story 4-10) ou affiche l'email si pas encore implémentée (stub)
  - État vide : illustration `"Aucune annonce pour l'instant. Soyez le premier à en publier !"`
  - Skeleton loading (Suspense boundary)
  - **Bouton "Publier une annonce"** visible uniquement aux utilisateurs vérifiés connectés

- **AC-6** Formulaire de publication `app/(frontend)/communaute/annonces/publier/page.tsx` (Client Component) :
  - Accessible uniquement aux `utilisateur-verifie` (redirection `/connexion` sinon)
  - Champs : titre, catégorie (select), description (textarea, compteur caractères 0/500), prix (optionnel), paroisse (pré-remplie depuis le profil), dateExpiration (date picker, max 30j), photo (upload optionnel)
  - Validation côté client : `react-hook-form` + Zod — erreurs inline sur chaque champ
  - Validation côté serveur : Server Action `app/actions/publier-petite-annonce.ts`
  - Upload photo : via `app/api/upload/petite-annonce/route.ts` (POST, multipart, validation MIME + taille, stockage Supabase Storage dans bucket `petites-annonces`)
  - Après soumission réussie : redirect vers `/communaute/annonces?published=1` avec banner de confirmation (ou `en_attente` si pré-modération)
  - Rate limit : 2 publications / heure / IP (prévenir spam)

- **AC-7** Page détail `app/(frontend)/communaute/annonces/[slug]/page.tsx` (Server Component, `revalidate = 60`) :
  - Titre, description complète, catégorie, prix, paroisse, date publication, photo
  - Bouton "Contacter le paroissien" → lien vers messagerie privée (story 4-10, stub si non implémentée)
  - Bouton "Signaler cette annonce" (lien vers `hooks/moderateContent.ts` story 2-8, ou nouvelle action dédiée)
  - Nom de l'auteur **masqué** publiquement (RGPD) — afficher uniquement la paroisse
  - Si l'utilisateur est l'auteur : bouton "Modifier" + bouton "Retirer mon annonce"
  - 404 si statut ≠ publiee ou si expirée

- **AC-8** Server Action `app/actions/publier-petite-annonce.ts` :
  - Valide Zod strict tous les champs
  - Vérifie quota 3 annonces publiées simultanées
  - Applique filtre badwords
  - Vérifie `premiereAnnonce` (flag KV `pa_trusted:<userId>`)
  - Crée l'enregistrement avec statut approprié
  - Si `statut: 'publiee'` → définit flag KV `pa_trusted:<userId>` (TTL 1 an)
  - Rate limit : 2 pub / heure / IP (KV)

- **AC-9** Server Action `app/actions/retirer-petite-annonce.ts` :
  - Vérifie que l'auteur est bien le propriétaire
  - Passe à `statut: 'retiree_auteur'`

- **AC-10** Migration Payload :
  - `pnpm payload:migrate:create --name petites_annonces_collection`
  - Index : `statut`, `paroisse`, `categorie`, `date_expiration`, `date_publication`
  - Committer et appliquer

- **AC-11** Tests :
  - `tests/e2e/petites-annonces.spec.ts` : liste charge, filtre catégorie, clic détail, formulaire publier (happy path), message `en_attente` si première annonce, retrait annonce auteur
  - `tests/unit/actions/publier-petite-annonce.test.ts` : quota 3 annonces, dateExpiration > 30j → rejet, badwords → en_attente, rate limit
  - `tests/unit/api/expire-petites-annonces.test.ts` : annonces expirées bien passées à `expiree`

## Tasks / Subtasks

- [ ] **Task 1 — Collection PetitesAnnonces (AC: #1, #2, #3, #10)**
  - [ ] 1.1 Créer `collections/PetitesAnnonces.ts`
  - [ ] 1.2 Hook `beforeChange` : validations, modération, quota
  - [ ] 1.3 RBAC complet
  - [ ] 1.4 Migration + index + commit

- [ ] **Task 2 — Logique de modération (AC: #2)**
  - [ ] 2.1 Intégrer `lib/moderation/badwords.ts` (story 2-9) dans le hook
  - [ ] 2.2 Logique flag KV `pa_trusted:<userId>`
  - [ ] 2.3 Quota max 3 annonces publiées simultanées

- [ ] **Task 3 — Cron expiration (AC: #4)**
  - [ ] 3.1 Créer `app/api/crons/expire-petites-annonces/route.ts`
  - [ ] 3.2 Sécurisation `CRON_SECRET` header (`lib/env.ts` + `ENV.md`)
  - [ ] 3.3 Configurer le Cron Trigger Cloudflare Pages (voir Dev Notes "Configuration Cron Cloudflare")
  - [ ] 3.4 Tester manuellement la route en dev avec `curl`
  - [ ] 3.5 Vérifier le déclenchement sur le dashboard Cloudflare après le premier cron

- [ ] **Task 4 — Page liste (AC: #5)**
  - [ ] 4.1 Créer `app/(frontend)/communaute/annonces/page.tsx`
  - [ ] 4.2 Pagination cursor-based + Server Action `load-more-petites-annonces.ts`
  - [ ] 4.3 Créer `components/communaute/annonces/petite-annonce-card.tsx`
  - [ ] 4.4 Créer `components/communaute/annonces/petite-annonce-card-skeleton.tsx`
  - [ ] 4.5 Filtres paroisse + catégorie (Suspense)

- [ ] **Task 5 — Formulaire publication (AC: #6)**
  - [ ] 5.1 Créer `app/(frontend)/communaute/annonces/publier/page.tsx`
  - [ ] 5.2 Formulaire react-hook-form + Zod
  - [ ] 5.3 Upload photo (`app/api/upload/petite-annonce/route.ts`)
  - [ ] 5.4 Server Action `publier-petite-annonce.ts`
  - [ ] 5.5 Rate limit 2/h/IP

- [ ] **Task 6 — Page détail (AC: #7)**
  - [ ] 6.1 Créer `app/(frontend)/communaute/annonces/[slug]/page.tsx`
  - [ ] 6.2 Boutons auteur (modifier/retirer) conditionnels
  - [ ] 6.3 Bouton contacter (stub messagerie)
  - [ ] 6.4 Bouton signaler

- [ ] **Task 7 — Server Actions retrait (AC: #9)**
  - [ ] 7.1 Créer `app/actions/retirer-petite-annonce.ts`

- [ ] **Task 8 — Tests (AC: #11)**
  - [ ] 8.1 `tests/e2e/petites-annonces.spec.ts`
  - [ ] 8.2 `tests/unit/actions/publier-petite-annonce.test.ts`
  - [ ] 8.3 `tests/unit/api/expire-petites-annonces.test.ts`

## Dev Notes

### Configuration Cron Cloudflare Pages

`@cloudflare/next-on-pages` expose les routes API Next.js comme des Cloudflare Workers Functions. Pour déclencher automatiquement la route cron, configurer un **Cron Trigger** dans le dashboard Cloudflare Pages :

**Via Cloudflare Dashboard (méthode principale) :**
1. Cloudflare Dashboard → Workers & Pages → sélectionner le projet → Settings → Functions
2. Section "Cron Triggers" → Add Cron Trigger
3. Cron expression : `0 3 * * *` (tous les jours à 03h00 UTC)
4. **Important** : les Cron Triggers CF Pages appellent une **Cloudflare Worker** schedule handler, pas directement une API route Next.js. Pour contourner, créer un fichier `functions/_cron.ts` à la racine (Cloudflare Pages Function) :

```typescript
// functions/_cron.ts — Cloudflare Pages Function (pas un fichier Next.js)
// Ce fichier est exécuté par le Cloudflare Worker scheduler
export const onScheduled: ExportedHandlerScheduledHandler = async (event, env, ctx) => {
  const cronSecret = env.CRON_SECRET
  const baseUrl = env.NEXT_PUBLIC_APP_URL ?? 'https://nimes-sud.catholique.fr'

  const response = await fetch(`${baseUrl}/api/crons/expire-petites-annonces`, {
    headers: { Authorization: `Bearer ${cronSecret}` },
  })

  if (!response.ok) {
    console.error(`Cron expire-petites-annonces failed: ${response.status}`)
  }
}
```

**`wrangler.toml`** (créer à la racine si inexistant, ou compléter l'existant) :
```toml
name = "nimes-sud-catholique"

[triggers]
crons = ["0 3 * * *"]
```

**Variables à ajouter dans Cloudflare Pages Settings → Environment Variables :**
- `CRON_SECRET` : même valeur que dans `.env.local`
- `NEXT_PUBLIC_APP_URL` : `https://nimes-sud.catholique.fr` (ou URL preview)

**Test en dev :** la route est testable directement sans le scheduler :
```bash
curl -X GET "http://localhost:3000/api/crons/expire-petites-annonces" \
  -H "Authorization: Bearer $(grep CRON_SECRET .env.local | cut -d= -f2)"
```

### Route de cron expiration

```typescript
// app/api/crons/expire-petites-annonces/route.ts
import { NextResponse } from 'next/server'
import { getPayload } from '@/lib/payload/getPayloadHMR'
import { getEnv } from '@/lib/env'

export async function GET(req: Request) {
  const auth = req.headers.get('authorization')
  const expected = `Bearer ${getEnv().CRON_SECRET}`
  if (auth !== expected) {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  const payload = await getPayload()
  const now = new Date().toISOString()

  const { docs } = await payload.find({
    collection: 'petites-annonces',
    where: {
      and: [
        { statut: { equals: 'publiee' } },
        { dateExpiration: { less_than: now } },
      ],
    },
    limit: 100,
    select: { id: true },
  })

  await Promise.allSettled(
    docs.map(doc =>
      payload.update({ collection: 'petites-annonces', id: doc.id, data: { statut: 'expiree' } }),
    ),
  )

  return NextResponse.json({ expired: docs.length })
}
```

### Hook `beforeChange` avec modération

```typescript
beforeChange: [
  async ({ data, operation, req }) => {
    if (operation !== 'create') return data

    // Quota 3 annonces publiées simultanées
    const existingPubliees = await req.payload.find({
      collection: 'petites-annonces',
      where: {
        and: [
          { auteur: { equals: req.user?.id } },
          { statut: { equals: 'publiee' } },
        ],
      },
      limit: 0,
    })
    if (existingPubliees.totalDocs >= 3) {
      throw new Error('Vous avez déjà 3 annonces publiées. Retirez-en une avant d\'en créer une nouvelle.')
    }

    // Validation dateExpiration
    const dateMax = new Date()
    dateMax.setDate(dateMax.getDate() + 30)
    if (data.dateExpiration && new Date(data.dateExpiration) > dateMax) {
      throw new Error('La date d\'expiration ne peut pas dépasser 30 jours.')
    }

    // Filtre badwords
    const { checkBadwords } = await import('@/lib/moderation/badwords')
    const text = `${data.titre} ${data.description}`
    const hasBadwords = checkBadwords(text)

    // Première annonce ?
    const { env } = getRequestContext()
    const isTrusted = !!(await env.RATE_LIMIT_KV.get(`pa_trusted:${req.user?.id}`))

    if (hasBadwords || !isTrusted) {
      data.statut = 'en_attente'
      data.premiereAnnonce = !isTrusted
    } else {
      data.statut = 'publiee'
      data.datePublication = new Date().toISOString()
      // Marquer comme trusted
      await env.RATE_LIMIT_KV.put(`pa_trusted:${req.user?.id}`, '1', { expirationTtl: 365 * 24 * 3600 })
    }

    return data
  },
],
```

### Upload photo

```typescript
// app/api/upload/petite-annonce/route.ts
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/payload/getCurrentUser'
import { createClient } from '@/lib/supabase/server'
import { rateLimitKV } from '@/lib/rate-limit/kv'
import { headers } from 'next/headers'

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_SIZE_BYTES = 5 * 1024 * 1024 // 5 Mo

export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || !['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(user.role)) {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  const ip = (await headers()).get('cf-connecting-ip') ?? 'unknown'
  const { allowed } = await rateLimitKV(`upload:pa:${ip}`, 10, 3600) // 10 uploads/heure
  if (!allowed) return new NextResponse('Too Many Requests', { status: 429 })

  const formData = await req.formData()
  const file = formData.get('file')
  if (!(file instanceof File)) return new NextResponse('No file', { status: 400 })

  if (!ALLOWED_TYPES.has(file.type)) return new NextResponse('Type non autorisé', { status: 400 })
  if (file.size > MAX_SIZE_BYTES) return new NextResponse('Fichier trop grand (max 5 Mo)', { status: 400 })

  const supabase = createClient()
  const filename = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const bytes = await file.arrayBuffer()

  const { data, error } = await supabase.storage.from('petites-annonces').upload(filename, bytes, {
    contentType: file.type,
    upsert: false,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const { data: urlData } = supabase.storage.from('petites-annonces').getPublicUrl(data.path)
  return NextResponse.json({ url: urlData.publicUrl, path: data.path })
}
```

### Pièges à éviter

- ❌ Ne **PAS** utiliser richText Lexical pour les petites annonces — textarea simple uniquement (anti-XSS, modération plus simple, champ description max 500 chars)
- ❌ Ne **PAS** exposer l'auteur (nom, email, ID) sur les pages publiques — RGPD
- ❌ Ne **PAS** faire la suppression physique des annonces — toujours changer le statut
- ❌ Ne **PAS** oublier la validation côté serveur de tous les champs (côté client = UX seulement)
- ❌ Ne **PAS** utiliser `force-dynamic` — `revalidate = 300` suffisant
- ⚠️ Le bucket Supabase `petites-annonces` doit avoir les RLS policies correctes : lecture publique pour les images publiées.
- ⚠️ Le formulaire de publication est Client Component mais la validation finale est Server Action — never trust client validation.

### Project Structure Notes

```
collections/PetitesAnnonces.ts                            (nouveau)
hooks/autoSlugPetiteAnnonce.ts                            (nouveau)
app/
  (frontend)/communaute/annonces/
    page.tsx                                              (nouveau)
    publier/page.tsx                                      (nouveau, Client)
    [slug]/page.tsx                                       (nouveau)
  actions/
    publier-petite-annonce.ts                             (nouveau)
    load-more-petites-annonces.ts                         (nouveau)
    retirer-petite-annonce.ts                             (nouveau)
  api/
    crons/expire-petites-annonces/route.ts                (nouveau)
    upload/petite-annonce/route.ts                        (nouveau)
components/communaute/annonces/
  petite-annonce-card.tsx                                 (nouveau)
  petite-annonce-card-skeleton.tsx                        (nouveau)
  petite-annonce-form.tsx                                 (nouveau, Client)
  petite-annonce-categorie-filter.tsx                     (nouveau, Client, Suspense)
  petite-annonce-empty.tsx                                (nouveau)
migrations/YYYYMMDD_petites_annonces_collection.ts        (nouveau)
tests/
  e2e/petites-annonces.spec.ts                            (nouveau)
  unit/actions/publier-petite-annonce.test.ts             (nouveau)
  unit/api/expire-petites-annonces.test.ts                (nouveau)
ENV.md                                                    (modifié — CRON_SECRET)
lib/env.ts                                                (modifié si CRON_SECRET pas encore là)
```

### References

- [Source: .claude/PRD.md — FR-11 Messagerie privée (stub lien contacter)]
- [Source: .claude/CLAUDE.md — "Pas de fetch côté client pour contenu public"]
- [Source: _bmad-output/implementation-artifacts/2-4-feed-annonces-filtrage-pagination-cursor.md — pattern cursor pagination]
- [Source: _bmad-output/implementation-artifacts/2-9-filtre-badwords-fr-editable.md — lib/moderation/badwords.ts]
- [Source: _bmad-output/implementation-artifacts/2-8-signalement-ticket-moderation.md — signalement]

### Library/Framework Requirements

- `react-hook-form` + `@hookform/resolvers` (déjà installés)
- `zod` (déjà installé)
- `sanitize-html` (déjà installé story 4-6) — pour la description sur le détail
- `date-fns` (déjà installé)

### Testing Requirements

- **E2E** `tests/e2e/petites-annonces.spec.ts` :
  1. Page `/communaute/annonces` charge
  2. Filtre catégorie `don` → seuls les dons
  3. "Charger plus" → 12 nouvelles annonces
  4. Clic carte → page détail
  5. Formulaire `publier` (mock auth vérifié) → redirect `?published=1`
  6. Première annonce → message `"En attente de modération"`
  7. Bouton "Retirer" sur détail → statut `retiree_auteur`, annonce disparaît du feed
  8. Route cron expire → annonces passées en `expiree`

- **Unit** `tests/unit/actions/publier-petite-annonce.test.ts` :
  1. Quota 3 → rejet avec message
  2. dateExpiration > 30j → rejet
  3. Badwords dans titre → `en_attente`
  4. Première annonce + pas de badwords → `en_attente`
  5. Utilisateur trusted + pas de badwords → `publiee`
  6. Rate limit 2/h → 3e tentative → erreur

## Security Requirements

- **RGPD** : auteur non exposé publiquement. Seule la paroisse est visible.
- Modération renforcée : première annonce toujours en `en_attente`.
- Upload photo : validation MIME serveur (pas seulement côté client), taille max 5 Mo.
- Cron sécurisé par `CRON_SECRET` header — ne jamais exposer la route sans auth.
- Rate limit publication 2/h/IP (KV — Accord 2).
- `CRON_SECRET` : string aléatoire ≥ 32 chars, documentée `ENV.md`.

## Performance Budget

- Page liste : `revalidate = 300` (5 min) — annonces changent fréquemment
- Pagination cursor-based : TTFB ≤ 500 ms
- Image petite annonce : WebP, aspect 16:9, lazy (sauf 3 premières `priority`)
- LCP ≤ 2.0 s mobile
- Cron : batch 100 expirations < 5 s

## Observability Requirements

- Plausible : `Petite Annonce Published` (props : `categorie`, `paroisse`, `hasPhoto`, `statut`)
- Plausible : `Petite Annonce View` (props : `slug`, `categorie`)
- Plausible : `Petite Annonce Contact Click` (props : `slug`)
- Log Pino : cron expiration `{ expired: N, durationMs }`
- Log warn si badwords détectés : `{ missionId, userId (hash), field: 'titre'|'description' }`

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret (CRON_SECRET non commité)

**Accord 2 : Rate limit KV.**
- [ ] `publier-petite-annonce.ts` utilise `rateLimitKV` (2/h)
- [ ] Upload route utilise `rateLimitKV` (10/h)
- [ ] Pas de Map()

**Accord 7 : Pas de `force-dynamic`.**
- [ ] Pages utilisent `revalidate`

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] `pnpm test:e2e` 8 cas verts
- [ ] Quota 3 annonces vérifié
- [ ] Modération première annonce vérifiée
- [ ] Cron expiration vérifié

**RGPD**
- [ ] Auteur non exposé en front (E2E vérifié)
- [ ] Suppression physique impossible (statut uniquement)

**Migration**
- [ ] Migration créée, commitée, appliquée
- [ ] Bucket Supabase `petites-annonces` créé (ou documenté dans `docs/setup-db.md`)

**Cron Cloudflare**
- [ ] `functions/_cron.ts` créé à la racine du projet
- [ ] `wrangler.toml` présent avec `[triggers] crons = ["0 3 * * *"]`
- [ ] `CRON_SECRET` et `NEXT_PUBLIC_APP_URL` configurés dans Cloudflare Pages Dashboard → Environment Variables
- [ ] Route cron testée manuellement en dev (réponse `{ expired: N }`)

**Documentation**
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis
- [ ] `CRON_SECRET` documenté dans `ENV.md`
- [ ] Procédure de configuration Cron Trigger documentée dans `docs/setup-db.md` ou `ARCHITECTURE_DECISIONS.md`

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
