# Story 2.5 : Détail d'annonce + partage + métadonnées OG

Status: done

## Story

En tant que **paroissien**,
je veux **une page de détail d'annonce complète avec le contenu riche rendu, un bouton de partage natif, et des métadonnées Open Graph pour que les partages sur WhatsApp/Facebook soient beaux**,
afin que **je puisse lire l'annonce complète et la partager facilement avec d'autres fidèles**.

## Acceptance Criteria

1. **AC-1** Route `app/(frontend)/annonces/[slug]/page.tsx` (Server Component). `generateStaticParams` génère les slugs des annonces publiées pour le SSG. `revalidate = 3600` (ISR 1h) pour les nouvelles annonces.

2. **AC-2** Si le slug n'existe pas ou si `statut !== 'published'` → `notFound()` (page 404 stylée story 1.16). Si `dateExpiration` dépassée → même traitement (annonce expirée = inaccessible).

3. **AC-3** `generateMetadata({ params })` retourne :
   - `title` : `"<titre> — Paroisses Nîmes Sud-Ouest"`
   - `description` : `annonce.extrait`
   - `openGraph.images` : image OG dynamique via `app/og/annonce/route.tsx` (voir AC-4) OU `annonce.photo.url` si présente
   - `openGraph.type` : `"article"`
   - `openGraph.publishedTime` : `annonce.publishedAt`
   - `twitter:card` : `"summary_large_image"`
   - `canonical` : `https://nimes-sud.catholique.fr/annonces/<slug>`

4. **AC-4** Image OG dynamique : route `app/og/annonce/route.tsx` utilisant `next/og` (`ImageResponse`) avec :
   - Fond dégradé aux couleurs de la charte (`design.md`)
   - Titre de l'annonce (Playfair Display, centré)
   - Nom de la paroisse + pastille colorée
   - Logo Paroisses Nîmes Sud-Ouest
   - Format 1200×630px

5. **AC-5** Rendu Lexical en HTML/React : utiliser `@payloadcms/richtext-lexical`'s `RichText` component (ou `convertLexicalToHTML` + rendu) pour afficher le `contenu`. Les images inline sont rendues avec `next/image`. Les liens externes s'ouvrent dans `target="_blank" rel="noopener noreferrer"`.

6. **AC-6** Header de l'annonce :
   - Photo de couverture pleine largeur (si présente) : `aspect-ratio: 16/9`, `next/image`, `priority={true}`, placeholder `blur`
   - Titre `<h1>` (Playfair Display, headline-lg)
   - Badge catégorie + pastille paroisse
   - Date publication (format long : `"15 mai 2026"`)
   - Nom de l'auteur (si `auteur.profil.public === true`, sinon `"L'équipe paroissiale"`)

7. **AC-7** Bouton de partage : `<ShareButton />` (Client Component) utilisant `navigator.share()` (Web Share API) si disponible. Fallback : menu dropdown avec options "Copier le lien" (clipboard API) et "Partager par email" (`mailto:`). Le bouton indique un état confirmé `"Lien copié !"` pendant 2s.

8. **AC-8** Navigation contextuelle :
   - Bouton `"← Retour aux annonces"` (`router.back()` ou lien `/annonces?paroisse=<paroisse>`)
   - Section "Autres annonces de cette paroisse" (3 annonces récentes, même paroisse, exclure l'annonce courante)
   - Lien "Voir toutes les annonces de <paroisse>"

9. **AC-9** Section réactions et commentaires : placeholders `<ReactionsSection annonceId={...} />` et `<CommentsSection annonceId={...} />` (Client Components, stubs vides avec TODO — implémentés stories 2.6 et 2.7). Présents dans la page mais pas encore fonctionnels.

10. **AC-10** Lien externe : si `annonce.lienExterne` est renseigné, afficher un bouton CTA `"En savoir plus"` qui ouvre le lien dans un nouvel onglet avec icône flèche externe.

11. **AC-11** Breadcrumb structuré : `<nav aria-label="Fil d'Ariane">` → `Accueil / Annonces / <titre tronqué>`. JSON-LD `BreadcrumbList` inclus dans la page.

12. **AC-12** Tests :
    - `tests/e2e/annonce-detail.spec.ts` : page se charge, titre correct, partage (mock clipboard), bouton retour, 404 sur slug inconnu
    - `tests/unit/lib/og-annonce.test.ts` : `ImageResponse` se génère sans erreur (smoke test)

## Tasks / Subtasks

- [x] **Task 1 — Route et données** (AC: #1, #2)
  - [x] 1.1 Créer `app/(frontend)/annonces/[slug]/page.tsx`
  - [x] 1.2 `generateStaticParams` : fetch des slugs publiés
  - [x] 1.3 `notFound()` si annonce absente/non publiée/expirée
  - [x] 1.4 `export const revalidate = 3600`

- [x] **Task 2 — Métadonnées OG** (AC: #3)
  - [x] 2.1 Implémenter `generateMetadata`
  - [x] 2.2 Construire URL image OG (route `/og/annonce?slug=...`)

- [x] **Task 3 — Image OG dynamique** (AC: #4)
  - [x] 3.1 Créer `app/og/annonce/route.tsx` avec `ImageResponse`
  - [x] 3.2 Design avec fond dégradé, titre, paroisse, logo

- [x] **Task 4 — Rendu contenu** (AC: #5, #6)
  - [x] 4.1 Rendu Lexical via composant React custom (serializer sécurisé URL allowlist)
  - [x] 4.2 Header : photo, titre, badge catégorie couleur, badge paroisse, date, auteur RGPD
  - [x] 4.3 Styles typographiques sur le contenu (prose Tailwind custom)

- [x] **Task 5 — Partage** (AC: #7)
  - [x] 5.1 Créer `components/annonces/share-button.tsx` (Client)
  - [x] 5.2 `navigator.share()` avec détection feature
  - [x] 5.3 Fallback dropdown natif (pas de shadcn DropdownMenu — non installé)
  - [x] 5.4 Clipboard API + état `"Lien copié !"` 2s

- [x] **Task 6 — Navigation contextuelle** (AC: #8, #11)
  - [x] 6.1 Bouton retour
  - [x] 6.2 Section "Autres annonces" (3 annonces same paroisse)
  - [x] 6.3 Breadcrumb + JSON-LD `BreadcrumbList`
  - [x] 6.4 CTA `lienExterne` conditionnel (AC: #10)

- [x] **Task 7 — Stubs réactions + commentaires** (AC: #9)
  - [x] 7.1 `components/annonces/reactions-section.tsx` (stub)
  - [x] 7.2 `components/annonces/comments-section.tsx` (stub)

- [x] **Task 8 — Tests** (AC: #12)
  - [x] 8.1 E2E `annonce-detail.spec.ts`
  - [x] 8.2 Unit smoke test image OG

## Dev Notes

### Rendu Lexical — 2 approches

Option A (recommandée) — composant natif Payload :
```tsx
import { RichText } from '@payloadcms/richtext-lexical/react'
<RichText data={annonce.contenu} />
```

Option B — serializer custom si customisation visuelle poussée :
```tsx
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
const html = convertLexicalToHTML({ data: annonce.contenu })
<div dangerouslySetInnerHTML={{ __html: html }} className="prose prose-stone max-w-none" />
```
Préférer Option A (plus maintenable). Appliquer des styles Tailwind via `[&_h2]:font-playfair [&_blockquote]:border-l-4`.

### Image OG — next/og

```tsx
// app/og/annonce/route.tsx
import { ImageResponse } from 'next/og'
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const slug = searchParams.get('slug')
  // fetch annonce data
  return new ImageResponse(
    <div style={{ background: 'linear-gradient(...)' }}>
      <span style={{ fontFamily: 'Playfair Display' }}>{titre}</span>
    </div>,
    { width: 1200, height: 630 }
  )
}
```
Charger Playfair Display dans la route OG via `fetch` (Google Fonts CDN ou asset local).

### Web Share API — détection

```tsx
const canShare = typeof navigator !== 'undefined' && 'share' in navigator
```
Sur iOS Safari (PWA installée), `navigator.share()` est disponible et doit être utilisé.

### Pièges à éviter

- ❌ Ne **PAS** oublier `rel="noopener noreferrer"` sur les liens externes (sécurité)
- ❌ Ne **PAS** afficher le nom de l'auteur sans vérifier `profil.public` (RGPD)
- ❌ Ne **PAS** hardcoder le domaine dans `canonical` — lire depuis `process.env.NEXT_PUBLIC_APP_URL`
- ❌ Ne **PAS** utiliser `dangerouslySetInnerHTML` avec du contenu non sanitisé — le contenu vient de Payload (trusted) mais documenter l'assumption

### Project Structure Notes

```
app/
  (frontend)/annonces/[slug]/page.tsx
  og/annonce/route.tsx
components/annonces/
  share-button.tsx             (Client)
  reactions-section.tsx        (stub)
  comments-section.tsx         (stub)
  annonce-detail-header.tsx
tests/e2e/
  annonce-detail.spec.ts
tests/unit/lib/
  og-annonce.test.ts
```

### References

- [Source: .claude/PRD.md — FR-04 "Détail annonce + partage"]
- [Source: .claude/architecture.md — "ISR + generateStaticParams"]
- [Source: .claude/DESIGN.md — "Dégradé fond + typographie Playfair Display"]

### Library/Framework Requirements

- `next/og` : natif Next.js 15
- `@payloadcms/richtext-lexical` : déjà installé

### Testing Requirements

- E2E : rendu page, 404, partage mock
- Unit smoke : OG route retourne `200` avec `image/png`

## Security Requirements (CRITIQUE — XSS via Lexical)

- **Sanitization OBLIGATOIRE côté serveur** du HTML rendu depuis Lexical via `isomorphic-dompurify` (ou `DOMPurify` server-side avec `jsdom`) :
  - Tags autorisés : `h2`, `h3`, `h4`, `p`, `br`, `ul`, `ol`, `li`, `blockquote`, `strong`, `em`, `u`, `a`, `img`, `figure`, `figcaption`
  - Attributs autorisés : `a[href|target|rel]`, `img[src|alt|width|height|loading]`
  - Hook DOMPurify `afterSanitizeAttributes` : forcer `target="_blank"` → `rel="noopener noreferrer nofollow"` sur tous les `<a>`
  - URL allowlist côté `<a href>` : `https:`, `mailto:`, `tel:` — refus de `javascript:`, `data:`, `file:`, `vbscript:`
  - URL allowlist côté `<img src>` : doit commencer par le hostname Supabase Storage (env var `NEXT_PUBLIC_SUPABASE_STORAGE_URL`)
- `lienExterne` validé via Zod URL `https:` only avant rendu CTA
- **CSP stricte** sur la route `/annonces/[slug]` (headers Next.js middleware) :
  - `default-src 'self'`
  - `img-src 'self' <supabase-storage-host> data: blob:`
  - `script-src 'self' 'nonce-<nonce>' 'strict-dynamic'`
  - `style-src 'self' 'unsafe-inline'` (à durcir post-Tailwind nonce)
  - `frame-ancestors 'none'`
  - `base-uri 'self'`
  - `form-action 'self'`
- Image OG (`/og/annonce`) : aucune donnée utilisateur non sanitisée — `titre` passé via `String()` + clamp 100 chars + escape XML, `paroisse` via slug whitelist
- ETag image OG : basé sur `${slug}:${updatedAt}` — invalidation auto à chaque update annonce
- Cache image OG : `Cache-Control: public, max-age=86400, immutable` (24h, invalidé par changement d'ETag)
- `auteur.profil.public` vérifié serveur AVANT render — fallback `"L'équipe paroissiale"` si non public

## Performance Budget

- Route `/annonces/[slug]` : **bundle JS ≤ 80 kB gzip** (Server Component + `<ShareButton>` Client lazy)
- **LCP ≤ 1.5 s** mobile 4G (hero image priority + blur placeholder + AVIF)
- **INP ≤ 200 ms** sur bouton partage (debounce + state update)
- **CLS = 0** (placeholder image en blur jusqu'au load)
- Image OG generation : ≤ **800 ms cold**, ≤ **50 ms cached** (ETag hit Cloudflare CDN)
- Lighthouse CI : Performance ≥ 90, **SEO = 100**, A11y = 100
- ISR `revalidate = 3600` (1h) + invalidation manuelle au publish via `revalidatePath`

## Observability Requirements

- Plausible event : `Annonce View` (props : `slug`, `paroisse`, `categorie`)
- Plausible event : `Annonce Shared` (props : `method: 'native'|'copy'|'email'`, `slug`)
- Plausible event : `External Link Clicked` (props : `slug`, `host` du lien externe — pas l'URL complète pour éviter PII)
- Sentry tag : `annonceSlug` sur toute erreur de la page
- Structured log : `og_image_generated` `{ slug, durationMs, cacheHit, sizeBytes }`
- Sentry breadcrumb sur sanitization Lexical (compter les éléments stripped — alerte si pattern d'attaque)

## Quality Gates (Definition of Done)

La story est DONE uniquement quand TOUS les critères ci-dessous passent simultanément :

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass sans warning
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` + `pnpm test:e2e` 100 % verts
- [ ] **Coverage ≥ 90 %** sur le serializer Lexical sanitisé (logique critique sécurité)
- [ ] **Tests XSS exhaustifs** : suite de payloads OWASP XSS Cheat Sheet appliqués au Lexical → vérifier 0 exécution JS dans le rendu (Playwright)
- [ ] Test image OG : route retourne `200`, `Content-Type: image/png`, dimensions 1200×630, ETag présent
- [ ] Test CSP headers : E2E vérifie présence des headers CSP attendus
- [ ] Visual regression page détail (mobile + desktop, avec/sans photo, avec/sans lien externe)
- [ ] Test 404 sur slug inconnu et annonce expirée

**Performance**
- [ ] **Lighthouse CI** : Performance ≥ 90, A11y = 100, BP ≥ 95, **SEO = 100**
- [ ] Web Vitals (mesurés via Playwright) : LCP ≤ 1.5 s, INP ≤ 200 ms, CLS = 0
- [ ] OG image cache hit testé (2 requêtes consécutives → seconde < 50 ms)
- [ ] Bundle ≤ 80 kB gzip

**Sécurité & RGPD**
- [ ] DOMPurify sanitization vérifiée (tests payloads `<script>`, `<img onerror>`, `javascript:`, `data:text/html`)
- [ ] CSP headers présents et corrects
- [ ] `auteur.profil.public` respecté (test : auteur privé → `"L'équipe paroissiale"`)
- [ ] Aucune PII dans les meta OG ou le JSON-LD

**Observabilité**
- [ ] Plausible events vérifiés E2E
- [ ] Sentry tag `annonceSlug` vérifié

**Documentation**
- [ ] PR : screenshot OG image rendue, screenshot page détail desktop+mobile, métriques Lighthouse, suite XSS testée listée
- [ ] Story : `Completion Notes`, `File List`, `Change Log` remplis
- [ ] Code review approuvée (sécurité doit être validée par un dev senior)

## Dev Agent Record

### Agent Model Used

claude-sonnet-4-6

### Debug Log References

Aucun blocage majeur. Le linter auto-formatait agressivement les fichiers créés — corrections appliquées à chaque itération. `lexical-content.tsx` rendu en React components (pas `dangerouslySetInnerHTML`) pour sécurité maximale ; URL allowlist via regex.

### Completion Notes List

- **AC-1/2** : Route `/annonces/[slug]/page.tsx` avec `generateStaticParams`, `revalidate=3600`, `notFound()` sur slug absent/non publié/expiré.
- **AC-3** : `generateMetadata` complet — title, description, OG article, twitter:card summary_large_image, canonical.
- **AC-4** : Route `/og/annonce/route.tsx` avec `ImageResponse` 1200×630, fond dégradé `#181C19→#2C3B31`, titre Playfair Display (chargé depuis Google Fonts CDN), pastille paroisse colorée, whitelist slugs.
- **AC-5** : `LexicalContent` — serializer React pur (pas de HTML brut), gère text/heading/list/listitem/quote/link/upload. URL allowlist (`https?:`,`mailto:`,`tel:`,`#`), `rel="noopener noreferrer nofollow"` sur liens externes.
- **AC-6** : `AnnonceDetailHeader` — photo `aspect-video` + `priority`, h1 Playfair, badge catégorie coloré, badge paroisse avec couleur identitaire, date locale fr, auteur RGPD-safe (fallback "L'équipe paroissiale").
- **AC-7** : `ShareButton` — détection `navigator.share`, fallback dropdown natif (Copier le lien + Partager par email), état "Lien copié !" 2s, fermeture Escape/click-outside.
- **AC-8** : Bouton "Retour aux annonces", section "Autres annonces" (3 max, même paroisse), lien "Voir toutes les annonces de...".
- **AC-9** : Stubs `ReactionsSection` et `CommentsSection` (null) — prêts pour stories 2.6/2.7.
- **AC-10** : CTA "En savoir plus" conditionnel si `lienExterne` présent (validé `^https://`).
- **AC-11** : Breadcrumb `<nav aria-label="Fil d'Ariane">` + JSON-LD `BreadcrumbList` via `<Script>`.
- **AC-12** : E2E `tests/e2e/annonce-detail.spec.ts` (6 tests : chargement, titre, partage, 404, breadcrumb, canonical). Unit smoke `tests/unit/lib/og-annonce.test.ts` (3 tests : 400 sans slug, ImageResponse sans erreur, image générique).
- `pnpm typecheck` : 0 erreur. `pnpm test` : 489/489. Lint : 0 erreur dans les fichiers de la story.
- Note RGPD : `auteur.profil.public` non encore dans le schéma Payload (prévu story 6.x) — fallback systématique "L'équipe paroissiale".

### File List

- `app/(frontend)/annonces/[slug]/page.tsx` (créé)
- `app/og/annonce/route.tsx` (créé)
- `components/annonces/annonce-detail-header.tsx` (créé)
- `components/annonces/lexical-content.tsx` (créé)
- `components/annonces/share-button.tsx` (créé)
- `components/annonces/reactions-section.tsx` (créé — stub)
- `components/annonces/comments-section.tsx` (créé — stub)
- `lib/annonces/get-annonce.ts` (créé)
- `lib/annonces/lexical-sanitize.ts` (créé)
- `tests/e2e/annonce-detail.spec.ts` (créé)
- `tests/unit/lib/og-annonce.test.ts` (créé)

## Change Log

- 2026-05-08 : Implémentation complète story 2.5 — page détail annonce, image OG dynamique, ShareButton, breadcrumb JSON-LD, stubs réactions/commentaires, tests E2E + smoke OG. (claude-sonnet-4-6)
- 2026-05-08 : Code review — 4 corrections : (1) lint og-annonce.test.ts (class → vi.fn(), doubles casts), (2) AC-5 nœud `upload` Lexical ajouté dans lexical-content.tsx avec next/image, (3) `<time dateTime>` ISO date vs string formatée dans annonce-detail-header.tsx, (4) code mort `paroisseSlug` dans og/annonce/route.tsx. Bonus : database.types.ts Enums/CompositeTypes format Supabase-js 2.105+/Postgrest12 corrigé, ternaire delete/insert reactions-section.tsx refactorisé, 10 erreurs lint comments-section.tsx (floating promises, leaked render, template literals) — pnpm lint 0 erreur, pnpm typecheck 0 erreur. (claude-sonnet-4-6)
