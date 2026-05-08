# Story 4-6 : Collection Groupes + page annuaire + mini-espace groupe

Status: backlog

## Story

En tant que **paroissien**, je veux consulter l'annuaire des groupes et mouvements de ma paroisse (scouts, chorale, EAP, catéchèse, Équipes Notre-Dame, etc.) et accéder à la page de chaque groupe pour découvrir sa description, son responsable et ses documents, afin de trouver facilement comment m'impliquer dans la vie communautaire.

## Acceptance Criteria

- **AC-1** Créer la collection Payload `Groupes` dans `collections/Groupes.ts` avec les champs suivants :
  - `nom` (text, required, max 100)
  - `slug` (text, unique, auto-généré hook `beforeValidate`)
  - `description` (richText Lexical — features : bold, italic, link, unorderedList, blockquote)
  - `paroisse` (relationship → Paroisses, required) — un groupe appartient à une seule paroisse (ou paroisse `notre-dame-des-enfants` pour les inter-paroisses)
  - `categorieGroupe` (select, required) : `chorale | catechese | scouts | eap | equipes-notre-dame | saint-vincent | jeunes | seniors | service | liturgie | autre`
  - `responsable` (group) : `nom` (text, required), `email` (email, nullable), `telephone` (text, nullable, format E.164 validé)
  - `image` (relationship → Medias, nullable — image de couverture du groupe)
  - `documents` (array, max 10) : items `{ titre: string, fichier: relationship → Medias }`
  - `actif` (checkbox, default: true) — les groupes inactifs n'apparaissent pas dans l'annuaire public
  - `ordrePriorite` (number, default: 0) — pour l'ordre d'affichage dans l'annuaire (0 = premier)
  - `statut` (select : `draft | published`, Payload drafts activé)
  - `createdAt`, `updatedAt`

- **AC-2** RBAC Groupes :
  - `read` : publié uniquement (`statut: published && actif: true`) pour les anonymes et utilisateurs. Les super-admin/pretre/contributeur voient tout.
  - `create` : super-admin, pretre
  - `update` : super-admin, pretre, contributeur (limité à sa paroisse via `validateParoisseContrib`)
  - `delete` : super-admin uniquement

- **AC-3** Hook `beforeValidate` : auto-slug depuis `nom`, dédupliqué. Validation format téléphone : si présent, doit matcher `/^\+?[\d\s\-\.]{8,15}$/`.

- **AC-4** Page `app/(frontend)/communaute/groupes/page.tsx` (Server Component, `revalidate = 3600`) :
  - Titre `"Groupes & Mouvements — Paroisses de Nîmes Sud-Ouest"` avec `generateMetadata`
  - Filtre paroisse via `searchParams.paroisse` (synchronisé avec ParishSelector, whitelist Zod)
  - Filtre catégorie via `searchParams.categorie` (chips horizontaux — toutes les catégorieGroupe)
  - Requête : groupes publiés, actifs, triés par `ordrePriorite ASC, nom ASC`
  - Grille : 1 col mobile, 2 col md, 3 col lg
  - Carte groupe `<GroupeCard />` : image (aspect 1:1, WebP, fallback initiales colorées), nom, catégorie badge, paroisse pastille, nom responsable (pas d'email/tél sur l'annuaire public pour anti-spam), lien `/communaute/groupes/[slug]`
  - État vide : illustration + `"Aucun groupe pour cette paroisse pour le moment."`
  - Skeleton : 6 cartes `<GroupeCardSkeleton>` pendant le chargement (Suspense boundary)
  - SEO : `generateMetadata` avec title, description, canonical, OG

- **AC-5** Page détail groupe `app/(frontend)/communaute/groupes/[slug]/page.tsx` (Server Component, `revalidate = 3600`, `generateStaticParams` depuis les groupes publiés) :
  - Header : image plein-format (si présente, next/image priority), nom (Playfair Display h1), paroisse, catégorie badge
  - Description : Lexical serializer → HTML sanitisé (server-side `sanitize-html` — leçon retro Epic 3)
  - Section "Responsable" : nom uniquement sur la page publique. Email/tél affichés uniquement aux utilisateurs connectés et vérifiés (vérification via `getCurrentUser()` côté server).
  - Section "Documents" : liste des documents téléchargeables avec icône type (PDF, image, autre), nom du fichier, bouton télécharger (lien direct Supabase Storage)
  - Bouton "Rejoindre ce groupe" → lien mailto vers le responsable (uniquement si email présent et utilisateur vérifié) ou lien vers la messagerie privée (story 4-10 — préparé mais stub si story non encore implémentée)
  - Breadcrumb : `Accueil > Communauté > Groupes & Mouvements > [Nom du groupe]`
  - 404 si groupe non trouvé ou non publié/inactif
  - SEO : `generateMetadata` avec title, description, og:image (image groupe ou OG default)

- **AC-6** Migration Payload :
  - `pnpm payload:migrate:create --name groupes_collection`
  - Index : `statut`, `paroisse`, `categorie_groupe`, `ordre_priorite`
  - Seed de démo : `scripts/seed-groupes.ts` avec 3 groupes (chorale NDE, scouts Saint-Pierre, catéchèse Bethléem)
  - Committer et appliquer

- **AC-7** Tests :
  - `tests/e2e/groupes-annuaire.spec.ts` : page annuaire charge, filtre paroisse, filtre catégorie, clic sur carte → page détail, documents téléchargeables (lien href présent), responsable email/tél masqués si non connecté
  - `tests/unit/collections/groupes.test.ts` : auto-slug, validation téléphone (format invalide rejeté), RBAC

## Tasks / Subtasks

- [ ] **Task 1 — Collection Groupes (AC: #1, #2, #3, #6)**
  - [ ] 1.1 Créer `collections/Groupes.ts`
  - [ ] 1.2 Hook `beforeValidate` : auto-slug + validation téléphone
  - [ ] 1.3 RBAC complet
  - [ ] 1.4 Ajouter dans `payload.config.ts`
  - [ ] 1.5 Migration + index + seed démo
  - [ ] 1.6 `pnpm payload:generate:types`

- [ ] **Task 2 — Page annuaire (AC: #4)**
  - [ ] 2.1 Créer `app/(frontend)/communaute/groupes/page.tsx`
  - [ ] 2.2 `generateMetadata`
  - [ ] 2.3 Valider searchParams Zod
  - [ ] 2.4 Requête Payload avec filtres et tri
  - [ ] 2.5 Créer `components/communaute/groupes/groupe-card.tsx`
  - [ ] 2.6 Créer `components/communaute/groupes/groupe-card-skeleton.tsx`
  - [ ] 2.7 Créer `components/communaute/groupes/categorie-filter-groupes.tsx` (Client, Suspense)
  - [ ] 2.8 Créer `components/communaute/groupes/empty-groupes.tsx`

- [ ] **Task 3 — Page détail groupe (AC: #5)**
  - [ ] 3.1 Créer `app/(frontend)/communaute/groupes/[slug]/page.tsx`
  - [ ] 3.2 `generateStaticParams` + `generateMetadata`
  - [ ] 3.3 Serializer Lexical → HTML sanitisé server-side
  - [ ] 3.4 Section responsable avec conditional auth
  - [ ] 3.5 Section documents avec icônes
  - [ ] 3.6 Bouton "Rejoindre" conditionnel
  - [ ] 3.7 Breadcrumb

- [ ] **Task 4 — Tests (AC: #7)**
  - [ ] 4.1 Créer `tests/e2e/groupes-annuaire.spec.ts`
  - [ ] 4.2 Créer `tests/unit/collections/groupes.test.ts`

## Dev Notes

### Fallback initiales colorées pour image groupe

```typescript
// lib/utils/initiales-avatar.ts
export function getInitiales(nom: string): string {
  return nom.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

// Couleur déterministe basée sur le nom
export function getAvatarColor(nom: string): string {
  const colors = ['#7A9E7E', '#9E7A7A', '#7A8E9E', '#9E9A7A', '#8E7A9E', '#7A9E9E']
  const hash = nom.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return colors[hash % colors.length]
}
```

```tsx
// Dans GroupeCard : si pas d'image → div avec initiales
{groupe.image ? (
  <Image src={groupe.image.url} alt={groupe.nom} fill className="object-cover" />
) : (
  <div className="w-full h-full flex items-center justify-center text-white font-bold text-2xl"
    style={{ backgroundColor: getAvatarColor(groupe.nom) }}>
    {getInitiales(groupe.nom)}
  </div>
)}
```

### Serializer Lexical → HTML server-side (leçon retro Epic 3 — sanitize côté serveur)

```typescript
// lib/payload/serialize-lexical.ts — doit exister depuis stories précédentes
// Si pas encore migré côté serveur, créer ici le sanitizer :
import sanitizeHtml from 'sanitize-html'

export function sanitizeLexicalHtml(rawHtml: string): string {
  return sanitizeHtml(rawHtml, {
    allowedTags: ['p', 'strong', 'em', 'a', 'ul', 'ol', 'li', 'blockquote', 'br'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    transformTags: {
      a: (_, attribs) => ({
        tagName: 'a',
        attribs: { ...attribs, rel: 'noopener noreferrer', target: '_blank' },
      }),
    },
  })
}
```

### `generateStaticParams` pour la page détail

```typescript
export async function generateStaticParams() {
  const payload = await getPayload()
  const { docs } = await payload.find({
    collection: 'groupes',
    where: { statut: { equals: 'published' }, actif: { equals: true } },
    select: { slug: true },
    limit: 500,
  })
  return docs.map(g => ({ slug: g.slug }))
}
```

### Accès conditionnel aux coordonnées responsable

```typescript
// Dans page détail — server-side
const currentUser = await getCurrentUser()
const canSeeContact = currentUser && ['utilisateur-verifie', 'contributeur', 'moderateur', 'pretre', 'super-admin'].includes(currentUser.role)
```

### Pièges à éviter

- ❌ Ne **PAS** afficher email/téléphone du responsable publiquement — anti-spam et RGPD
- ❌ Ne **PAS** utiliser `dangerouslySetInnerHTML` sans `sanitizeHtml` server-side sur la description Lexical (leçon retro Epic 3)
- ❌ Ne **PAS** utiliser `force-dynamic` — `revalidate = 3600` pour l'annuaire
- ❌ Ne **PAS** oublier `generateStaticParams` sur la page détail — permet la génération statique à build time
- ⚠️ Les membres (relation[] → utilisateurs) sont dans le schéma architecture.md mais **ne sont PAS exposés dans l'UI** dans cette story (RGPD). Ils sont gérables dans le CMS admin uniquement.

### Project Structure Notes

```
collections/Groupes.ts                               (nouveau)
hooks/autoSlugGroupe.ts                              (nouveau)
app/(frontend)/communaute/groupes/
  page.tsx                                           (nouveau)
  [slug]/page.tsx                                    (nouveau)
components/communaute/groupes/
  groupe-card.tsx                                    (nouveau)
  groupe-card-skeleton.tsx                           (nouveau)
  categorie-filter-groupes.tsx                       (nouveau, Client, Suspense)
  empty-groupes.tsx                                  (nouveau)
lib/utils/
  initiales-avatar.ts                               (nouveau)
scripts/seed-groupes.ts                              (nouveau)
migrations/
  YYYYMMDD_HHMMSS_groupes_collection.ts              (nouveau)
  index.ts                                           (modifié)
tests/
  e2e/groupes-annuaire.spec.ts                       (nouveau)
  unit/collections/groupes.test.ts                   (nouveau)
payload.config.ts                                    (modifié)
payload-types.ts                                     (modifié)
package.json                                         (modifié — seed:groupes)
```

### References

- [Source: .claude/architecture.md — Collection Groupes]
- [Source: .claude/PRD.md — FR-09 Annuaire des groupes]
- [Source: _bmad-output/implementation-artifacts/3-A-appendice-corrections-critiques-epic3.md — A1 sanitize-html serveur]
- [Source: collections/Annonces.ts — pattern RBAC]
- [Source: hooks/autoSlugHomelie.ts — pattern auto-slug]

### Library/Framework Requirements

- `sanitize-html` (à vérifier / installer) : sanitisation HTML Lexical côté serveur — OBLIGATOIRE (leçon retro Epic 3)
- `date-fns` (déjà installé)
- `lucide-react` : FileText, Download, Users, Mail, Phone

### Testing Requirements

- **E2E** `tests/e2e/groupes-annuaire.spec.ts` :
  1. `/communaute/groupes` charge sans erreur
  2. Filtre catégorie `chorale` → seule la chorale visible
  3. Filtre paroisse `bethleem` → groupes Bethléem uniquement
  4. Clic carte → `/communaute/groupes/[slug]` chargée
  5. Email responsable absent sur page détail (utilisateur non connecté)
  6. Document téléchargeable : lien `href` présent et non vide
  7. 404 sur slug inexistant

- **Unit** `tests/unit/collections/groupes.test.ts` :
  1. Auto-slug `"Chorale de Noël"` → `chorale-de-noel`
  2. Slug dédupliqué si collision
  3. Téléphone `"+33612345678"` → valide
  4. Téléphone `"not-a-phone"` → throw
  5. RBAC read public → uniquement publiés + actifs
  6. RBAC contributeur → peut update sa paroisse uniquement

## Security Requirements

- Téléphone et email du responsable : non exposés aux anonymes (vérification server-side dans le RSC page détail).
- `sanitize-html` côté serveur sur tout contenu Lexical rendu (`<div dangerouslySetInnerHTML>` uniquement après sanitisation).
- Documents : les URLs Supabase Storage sont publiques mais les fichiers ne contiennent pas de données personnelles sensibles (documents paroissiaux).
- RBAC : un contributeur ne peut modifier que les groupes de sa paroisse.

## Performance Budget

- `generateStaticParams` : pages détail groupe générées statiquement → TTFB < 50 ms (CDN Cloudflare)
- Page annuaire : `revalidate = 3600` → requête Payload 1×/heure max
- Image groupe : WebP, aspect-ratio 1:1 fixe → 0 CLS
- LCP page annuaire : ≤ 2.5 s mobile (images above-fold avec `priority` si fold 1)
- Lighthouse CI : Performance ≥ 90, A11y = 100, SEO ≥ 95

## Observability Requirements

- Plausible : `Groupes Annuaire View` (props : `paroisse`, `categorie`, `count`)
- Plausible : `Groupe Detail View` (props : `slug`, `categorie`, `paroisse`)
- Plausible : `Groupe Rejoindre Click` (props : `slug`)

## Quality Gates (Definition of Done)

**Accord 6 : Fichiers commités avant DONE.**

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret
- [ ] `git status` 0 untracked

**Accord 7 : Pas de `force-dynamic`.**
- [ ] `revalidate = 3600` sur les deux pages

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] `pnpm test:e2e` 7 cas verts
- [ ] Test responsable email masqué vérifiéSécurité

**Sécurité**
- [ ] `sanitize-html` serveur sur Lexical description (pas de `dangerouslySetInnerHTML` brut)
- [ ] Email/tél responsable non exposé en anonyme (E2E vérifié)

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
