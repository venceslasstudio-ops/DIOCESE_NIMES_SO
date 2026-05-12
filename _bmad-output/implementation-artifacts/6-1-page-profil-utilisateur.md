# Story 6.1 : Page profil utilisateur (édition nom, paroisse, photo perso, bio, champs custom)

Status: draft

## Story

En tant qu'**utilisateur connecté**,
je veux **une page `/parametres/profil` qui me permet d'éditer mes informations personnelles (nom complet, paroisse d'appartenance, bio, photo personnelle uploadable, champs facultatifs), avec auto-save discret, validation stricte, et état de sauvegarde annoncé en aria-live**,
afin de **personnaliser ma présence dans la communauté paroissiale sans friction, en gardant le contrôle de mes données et avec la garantie que ce que je vois est exactement ce que les autres verront**.

## Contexte et dépendances

- **Pré-requis** : Story 1.4 (`getCurrentUser`), 1.7 (collection `Utilisateurs` + RBAC), 1.8 (Medias + Supabase Storage), 1.9 (types Payload générés), 1.10 (navbar slot), 2.1 (sélecteur paroisse — réutiliser les couleurs paroisse).
- **Couplages** : Story 6.2 (galerie avatars saints — alternative à la photo perso), 6.6 (confidentialité — visibilité du profil), 6.8 (modération — un profil signalé peut être verrouillé), 7.9 (profils publics prêtres — réutilise le rendu de profil).
- **Source de vérité** : `collections/Utilisateurs.ts` (déjà existante, story 1.7). Cette story **ne refait pas le schéma** — elle expose et opérationnalise les champs déjà présents (`nom`, `paroisse`, `photoUrl`, `photoSaintSlug`, `bio`, `champsCustom`).
- **Hors-périmètre** : changement d'email (flow Supabase dédié, hors story), changement de rôle (super-admin uniquement via `/admin`), suppression de compte (story 6.7).

## Acceptance Criteria

1. **AC-1 — Endpoint `GET /api/profile/me`** :
   - Auth required (401 si pas de session).
   - Retourne le profil **filtré pour l'auto-consommation** :
     ```ts
     interface ProfileMe {
       id: number
       supabaseUid: string  // pour pré-remplir flow Supabase change-email
       email: string  // lecture seule
       nom: string
       photoUrl: string | null
       photoSaintSlug: string | null
       paroisse: { id: number; slug: string; nom: string; couleur: string } | null
       bio: string | null
       champsCustom: Record<string, string> | null
       role: 'super-admin' | 'pretre' | 'contributeur' | 'moderateur' | 'utilisateur-verifie' | 'utilisateur'
       verifie: boolean
       paroissesContrib: Array<{ id: number; slug: string; nom: string }>  // vide pour non-contributeurs
       acceptedCguVersion: string | null
       createdAt: string  // ISO
     }
     ```
   - **Ne retourne JAMAIS** : `pushSubscription`, `notifPrefs`, `archived`, `archivedAt`, `acceptedConfidentialiteVersion` (gérés par d'autres stories).
   - Cache `private, no-store`.
   - Response p95 ≤ **80 ms**.

2. **AC-2 — Endpoint `PATCH /api/profile/me`** :
   - Auth required.
   - Validation Zod stricte :
     ```ts
     const profileUpdateSchema = z.object({
       nom: z.string().trim().min(2, 'Nom trop court').max(80, 'Nom trop long').optional(),
       bio: z.string().trim().max(500).nullable().optional(),
       paroisse: z.union([z.number().int().positive(), z.null()]).optional(),
       photoSaintSlug: z.union([z.string().regex(/^[a-z0-9-]{2,64}$/), z.null()]).optional(),
       photoUrl: z.union([z.string().url().max(500), z.null()]).optional(),
       champsCustom: z.record(z.string().min(1).max(40), z.string().max(200)).nullable().optional(),
     })
     ```
   - **Règles métier** :
     - `paroisse` accepte uniquement un id de paroisse existante (vérif DB).
     - `photoSaintSlug` doit exister dans la liste blanche (story 6.2 — fichier `lib/avatars/saints-catalog.ts`). Si la liste blanche n'est pas encore livrée, on accepte n'importe quel slug valide regex mais on log un warning Pino `profile.saint_slug_unverified`.
     - `photoUrl` doit pointer vers Supabase Storage de la bucket `medias` (préfixe `https://<project-ref>.supabase.co/storage/v1/object/public/medias/`) **ou** être `null`. Refuser toute URL externe (anti-CSP-leak + RGPD).
     - Si `photoUrl` est mis à une nouvelle valeur, l'ancienne URL (si appartenait à ce user) est marquée pour suppression différée (job cron `medias-cleanup` — créer un ticket de TODO si le job n'existe pas ; **ne pas supprimer immédiatement** pour éviter race condition CDN).
     - `champsCustom` : max **8 clés**, chaque clé `^[a-z][a-z0-9_]{1,39}$`, valeurs sanitizées via `sanitize-html` (allowedTags: [], allowedAttributes: {}).
     - **Anti-XSS bio** : sanitize-html allowedTags `['b','i','em','strong','br','p','a']`, allowedAttributes `{ a: ['href','rel','target'] }`, transformTags pour forcer `rel="noopener noreferrer ugc"` et `target="_blank"` sur tout `<a>`. Maxlength **après** sanitize.
   - **Anti-escalade** : refuser tout champ non listé dans le schéma (`strict: false` mais on ignore — pas de `passthrough`). Retourner 422 si tentative sur `role`, `verifie`, `email`, `supabase_uid`, `paroissesContrib`.
   - Réponse 200 : nouveau `ProfileMe`.
   - Rate-limit : **30 PATCH / 60 s / userId** via `lib/rate-limit/kv.ts` (auto-save debounce 600 ms → marge confortable mais bloque les abus).
   - **Idempotence** : 2 PATCH identiques back-to-back ne créent qu'une seule entrée audit log.

3. **AC-3 — Page `/parametres/profil`** :
   - **Server Component** `app/(frontend)/parametres/profil/page.tsx` :
     - SSR initial : fetch `getCurrentUser()` → si null, redirect `/connexion?next=/parametres/profil`.
     - Fetch les 5 paroisses (cache 1h via `unstable_cache` ou `revalidate: 3600`) pour peupler le `<select paroisse>`.
     - Layout : conteneur `max-w-2xl mx-auto px-4 py-8 md:py-12`.
     - Heading `<h1>` Playfair Display 36px (token `headline-lg`) : « Mon profil ».
     - Sous-titre Geist 14px : « Ces informations sont visibles dans le respect de tes préférences de confidentialité ».
   - **Sections** (chacune dans une `<section>` avec `<h2>` 18px + séparateur 4px) :
     1. **Identité** : avatar (preview) + nom + bio.
     2. **Paroisse** : sélecteur de paroisse principale (réutiliser `<ParishSelector>` story 2.1 en mode `radio`).
     3. **Photo de profil** : choix entre « Photo personnelle (upload) » et « Avatar saint » (lien vers `/parametres/profil/saint` — story 6.2) et « Initiales » (pas de photo).
     4. **Champs facultatifs** : `champsCustom` — UI dynamique (ajouter/supprimer paire clé/valeur).
     5. **Compte** (read-only) : email + rôle + date d'inscription + lien vers `/parametres/securite` (placeholder).
   - **Client Component** `profile-form.tsx` :
     - `'use client'`.
     - Hook `useProfileForm()` qui :
       - Gère l'état local (React Hook Form + Zod resolver).
       - Auto-save sur blur + debounce 600 ms (réutiliser le pattern story 5.4 — extraire dans `lib/forms/use-auto-save.ts` si pas déjà fait).
       - Optimistic update sur PATCH.
       - Sur erreur 422 → revert local + toast erreur ciblé (champ).
       - Indicateur de sauvegarde : `<SaveIndicator state={'idle'|'saving'|'saved'|'error'} />` avec `aria-live="polite"`.
   - **Upload photo perso** :
     - Composant `<PhotoUploader currentUrl={...} />` (client).
     - Input `<input type="file" accept="image/jpeg,image/png,image/webp">` avec drag&drop fallback.
     - Validation client : taille ≤ **3 MB**, dimensions min **200×200**, max **4000×4000**.
     - POST `/api/profile/photo` (multipart) :
       - Auth + rate-limit **5 uploads / 5 min / user**.
       - Server-side : revalider type MIME (`file-type` magic bytes — pas confiance dans content-type), redimensionnement `sharp` (`512×512` cover + WebP qualité 85), upload Supabase Storage bucket `medias` dans le préfixe `users/<userId>/avatar-<timestamp>.webp`, retour `{ url: string }`.
       - Le PATCH du `photoUrl` est fait **par le client** après réception de l'URL (et non automatiquement côté serveur — séparation des responsabilités, audit log clair).
       - Anti-malware : si l'image est manifestement corrompue (sharp throw) → 422.
     - Preview circulaire 96×96 desktop / 80×80 mobile.
     - Bouton « Supprimer la photo » → PATCH `photoUrl: null` (et schedule cleanup côté serveur).

4. **AC-4 — Rendu avatar fallback (composant partagé `<UserAvatar>`)** :
   - Cohérent **partout dans l'app** (feed, commentaires, navbar profil, profils publics).
   - Logique de fallback **ordonnée** :
     1. Si `photoUrl` non-null + chargement OK → image.
     2. Sinon si `photoSaintSlug` non-null → avatar saint (story 6.2 — composant `<SaintAvatar slug={...} />`).
     3. Sinon → initiales (`nom` → 2 premières lettres majuscules — gestion noms composés « Marie-Pierre » → « MP », et un seul mot « Cécile » → « CE »).
   - Props : `{ user: { nom: string; photoUrl?: string|null; photoSaintSlug?: string|null }, size: 'xs'|'sm'|'md'|'lg'|'xl', className?: string }`.
   - Sizes : xs=24, sm=32, md=40, lg=64, xl=96 (pixels).
   - Background fallback initiales : gradient déterministe via hash(nom) → palette de **6 couleurs** dérivées de `--color-primary` (variation hue ±20°).
   - `<img loading="lazy" decoding="async" alt="">` (alt vide car décoratif quand un nom est affiché à côté ; sinon alt=`Photo de ${nom}`).
   - **Pas de skeleton** sur l'avatar (synchrone DOM, instantané).
   - Fichier : `components/user/user-avatar.tsx`. **Cette story crée le composant définitif**. Si une version simplifiée existe ailleurs, la consolider et migrer les usages.

5. **AC-5 — Bio rich-text minimal** :
   - Le champ bio accepte **texte simple + retours ligne + 1 niveau de lien**. **Pas de Lexical** (overkill, ne marche pas mobile).
   - UI : `<textarea>` 5 lignes + compteur `xxx / 500` en bas à droite, couleur rouge si > 480.
   - Au save, sanitize-html (cf. AC-2).
   - Affichage public (story 7.9) : `dangerouslySetInnerHTML` du HTML déjà sanitizé (jamais re-sanitize au render).
   - Markdown léger autorisé en input (parse côté serveur si on détecte `**`, `*`, `\n\n`) :
     - `**bold**` → `<strong>`
     - `*italic*` → `<em>`
     - `[text](url)` → `<a href=url>text</a>` (rel/target forcés)
     - `\n\n` → `<p>`
     - `\n` → `<br>`
   - Utiliser `marked` avec `gfm: false`, `breaks: true`, post-traitement sanitize-html. **Ajouter `marked` aux deps** si absent (justifier : 30 kB minifié, alternative est `remark` qui est plus lourd).

6. **AC-6 — Champs custom (extensibilité v2)** :
   - UI : un bouton « + Ajouter un champ » qui ajoute une ligne `<input key>` + `<input value>` + bouton supprimer.
   - Suggestions de clés (datalist) : `telephone_paroisse`, `instagram`, `competences`, `disponibilites`, `fonction_eap`.
   - Clés validées regex `^[a-z][a-z0-9_]{1,39}$`. UI affiche label humain via `lib/profile/custom-field-labels.ts` :
     ```ts
     export const CUSTOM_FIELD_LABELS: Record<string, { label: string; placeholder: string }> = {
       telephone_paroisse: { label: 'Téléphone (paroisse)', placeholder: '04 66 ...' },
       instagram: { label: 'Instagram', placeholder: '@pseudo' },
       competences: { label: 'Compétences / charismes', placeholder: 'Musique liturgique, ...' },
       // ...
     }
     ```
   - Clé inconnue → label = clé brute (formatée snake→title case).
   - Max **8 clés** côté UI (bouton désactivé au-delà).

7. **AC-7 — A11y AAA** :
   - Chaque `<input>` a un `<label htmlFor>` explicite.
   - `<form>` racine : `<form aria-labelledby="profil-heading">`.
   - Erreurs de validation : `aria-invalid="true"` + `aria-describedby` pointant vers un `<p id="error-nom">`.
   - Auto-save : annonce `<div role="status" aria-live="polite">Modifications enregistrées</div>` (polite, pas assertive — pas d'interruption lecteur d'écran).
   - Upload photo : `<input type="file">` avec `<label>` cliquable + `<button>` redondant (« Choisir une photo »).
   - Contraste 7:1 vérifié sur tous les textes (placeholder inclus).
   - Focus ring visible (`focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]`).
   - Reduced motion : pas d'animation d'apparition du SaveIndicator (`@media (prefers-reduced-motion: reduce)` → opacity instant).
   - Test axe-playwright : 0 violation niveau AAA.
   - Test navigation clavier : Tab parcourt tous les contrôles dans l'ordre logique, Shift+Tab inverse.
   - Test lecteur d'écran (script Playwright + macOS VoiceOver guidelines documenté — pas auto, mais checklist) : énoncer correctement chaque champ.

8. **AC-8 — Audit log + observabilité** :
   - Toute modification PATCH `/api/profile/me` génère une entrée dans `AuditLogs` (collection existante, vérifier dans `collections/AuditLogs.ts`) avec :
     ```ts
     {
       actorId: user.id,
       action: 'profile.update',
       resourceType: 'utilisateurs',
       resourceId: user.id,
       diff: { /* shallow diff old → new, AVEC redaction des champs sensibles */ },
       at: new Date(),
       ip: anonymizeIP(req.headers['x-forwarded-for']),  // /24 IPv4, /48 IPv6
       userAgent: req.headers['user-agent']?.slice(0, 200),
     }
     ```
   - Le diff **ne contient pas** la valeur en clair de `photoUrl` (juste `{ changed: true }`) — minimiser surface RGPD logs.
   - Upload photo loggué séparément : `profile.photo_upload` avec `{ sizeBytes, mimeType, durationMs }`.
   - Plausible events : `Profile Edited` (anonyme), `Profile Photo Uploaded`, `Profile Photo Removed`.
   - Sentry : capture toute 5xx, **pas** les 4xx (sauf 429 — qui est un signal abus).

9. **AC-9 — Tests** :
   - **Unit** `lib/profile/sanitize-bio.test.ts` : 12+ cas (XSS, markdown léger, troncature, sanitize correct).
   - **Unit** `lib/profile/custom-fields.test.ts` : validation clés/valeurs, max 8, regex.
   - **Unit** `components/user/user-avatar.test.tsx` : 3 fallbacks (photo → saint → initiales), hash déterministe couleur, sizes.
   - **API** `app/api/profile/me/route.test.ts` (Vitest) :
     - GET sans auth → 401.
     - GET avec auth → shape correcte (no leak champs sensibles).
     - PATCH champs interdits → 422.
     - PATCH paroisse invalide → 422.
     - PATCH photoUrl externe → 422.
     - PATCH bio avec XSS → sanitize correct.
     - PATCH rate-limit après 30 req → 429.
   - **API** `app/api/profile/photo/route.test.ts` :
     - Upload OK → URL retournée, fichier dans bucket.
     - Upload > 3 MB → 413.
     - Upload mauvais MIME → 415.
     - Upload magic bytes ≠ extension → 415.
     - Rate-limit 6e upload en 5 min → 429.
   - **Integration** `tests/integration/profile-flow.test.ts` : login → GET profile → PATCH nom → GET vérifie → audit log présent.
   - **Playwright** `tests/e2e/profile-edit.spec.ts` :
     - Login + ouvrir `/parametres/profil` → champs préremplis.
     - Modifier nom + blur → SaveIndicator `saved` apparaît < 1.5 s.
     - Upload photo via drag&drop → preview affiche → recharge page → photo persiste.
     - Bio markdown léger → rendu correct dans preview.
     - Erreur 422 nom trop court → message inline.
     - axe AAA : 0 violation.

10. **AC-10 — Performance et sécurité** :
    - Page `/parametres/profil` : LCP mobile ≤ **1.6 s**, bundle client ≤ **22 kB gzip** (React Hook Form ~ 12 kB + marked ~ 30 kB **dynamiquement importé** au focus du textarea bio).
    - GET `/api/profile/me` p95 ≤ **80 ms**.
    - PATCH p95 ≤ **150 ms**.
    - Upload photo p95 ≤ **2.5 s** (incluant sharp resize).
    - CSP : la page hérite du CSP global, **photoUrl** est servi depuis Supabase Storage (whitelist `img-src` dans CSP du layout racine — vérifier story 1.16).
    - Pas d'inline `<script>` (next/script avec strategy si analytics).

11. **AC-11 — Documentation** :
    - `docs/architecture/profile-page.md` :
      - Schéma de données (champs Utilisateurs exposés).
      - Diagramme flow PATCH avec auto-save + audit log.
      - Section « Comment ajouter un champ custom (v2) ».
    - ADR : « Pourquoi pas Lexical pour la bio » (poids bundle, mobile UX).
    - ADR : « Pourquoi auto-save 600 ms et pas bouton Enregistrer » (cohérent story 5.4).
    - Update `docs/setup-db.md` : préfixe Supabase Storage `users/<userId>/avatar-*.webp` à documenter (cleanup policy).

## Tasks / Subtasks

- [ ] **Task 1 — API `/api/profile/me`** (AC #1, #2, #8)
  - [ ] 1.1 `app/api/profile/me/route.ts` GET + PATCH.
  - [ ] 1.2 Zod schema `lib/profile/profile-schema.ts`.
  - [ ] 1.3 Helper `lib/profile/serialize-profile.ts` (filtre champs sensibles).
  - [ ] 1.4 Sanitize bio + markdown léger : `lib/profile/sanitize-bio.ts`.
  - [ ] 1.5 Audit log hook (réutiliser `AuditLogs` collection).
  - [ ] 1.6 Rate-limit KV intégré.

- [ ] **Task 2 — API `/api/profile/photo`** (AC #3)
  - [ ] 2.1 `app/api/profile/photo/route.ts` POST multipart.
  - [ ] 2.2 Validation magic bytes via `file-type`.
  - [ ] 2.3 `sharp` resize 512×512 cover WebP q85.
  - [ ] 2.4 Upload bucket `medias` préfixe `users/<userId>/`.
  - [ ] 2.5 Rate-limit 5/5min.
  - [ ] 2.6 Cleanup ancien fichier (différé — créer ticket job si pas existant).

- [ ] **Task 3 — Composant `<UserAvatar>`** (AC #4)
  - [ ] 3.1 `components/user/user-avatar.tsx`.
  - [ ] 3.2 Hash déterministe → couleur gradient.
  - [ ] 3.3 Migrer les usages existants (grep `photoUrl` + `nom` + render avatar).
  - [ ] 3.4 Tests unit.

- [ ] **Task 4 — Page `/parametres/profil`** (AC #3, #5, #6, #7)
  - [ ] 4.1 Server Component shell + fetch paroisses.
  - [ ] 4.2 `profile-form.tsx` client + RHF + Zod.
  - [ ] 4.3 `<PhotoUploader>` drag&drop.
  - [ ] 4.4 `<BioEditor>` textarea + compteur + preview markdown.
  - [ ] 4.5 `<CustomFieldsEditor>` dynamique.
  - [ ] 4.6 `<SaveIndicator>` aria-live.
  - [ ] 4.7 Hook `useAutoSave` partagé (`lib/forms/use-auto-save.ts`).

- [ ] **Task 5 — Tests** (AC #9)
  - [ ] 5.1 Unit sanitize-bio (12 cas).
  - [ ] 5.2 Unit custom-fields.
  - [ ] 5.3 Unit UserAvatar (3 fallbacks).
  - [ ] 5.4 API tests (8 cas /me + 5 cas /photo).
  - [ ] 5.5 Integration flow.
  - [ ] 5.6 Playwright 6 cas + axe.

- [ ] **Task 6 — Documentation** (AC #11)
  - [ ] 6.1 `docs/architecture/profile-page.md`.
  - [ ] 6.2 ADR Lexical vs textarea.
  - [ ] 6.3 ADR auto-save (référence story 5.4).
  - [ ] 6.4 Update setup-db.md cleanup.

## Dev Notes

### Anti-pattern photo upload

Ne **PAS** uploader directement depuis le client vers Supabase Storage via clé service_role (impossible — leak). On passe par notre API qui :
1. Reçoit le multipart côté serveur.
2. Valide magic bytes (un `.exe` renommé `.png` est refusé par `file-type`).
3. Resize avec `sharp` côté Cloudflare Pages — **vérifier que `sharp` fonctionne dans le runtime CF Pages** (la version Node 20 compat est nécessaire ; sinon fallback `@cf-wasm/photon`). Documenter le choix retenu.
4. Upload vers Supabase Storage avec la clé service_role (secret côté serveur uniquement).

### Pourquoi pas `useFormState` Next.js ?

`useFormState` (server actions) ne joue pas bien avec auto-save granulaire — chaque champ déclencherait une action server distincte, perte d'optimistic state. RHF + fetch PATCH est plus prévisible et reproductible avec les autres pages parametres.

### Pattern auto-save partagé

```ts
// lib/forms/use-auto-save.ts
export function useAutoSave<T>(opts: {
  values: T
  onSave: (patch: Partial<T>) => Promise<void>
  debounceMs?: number  // default 600
}): { state: 'idle'|'saving'|'saved'|'error'; lastSavedAt?: number }
```

Idée : le hook ne PATCH que les champs `dirty` (RHF expose `formState.dirtyFields`). Évite d'envoyer le payload entier à chaque keystroke.

### Cleanup photos anciennes (job différé)

Job cron `medias-cleanup` (à créer dans `crons/index.ts` si absent) : tous les jours à 5h, lister les fichiers dans `users/*/avatar-*` dont l'URL n'est plus référencée dans aucun `utilisateurs.photoUrl` et qui sont âgés > 24h → delete. **Toujours** la fenêtre 24h pour absorber un revert et la propagation CDN.

### Pièges à éviter

- ❌ Ne **PAS** stocker la photo en base64 dans la DB (pollution + perf désastreuse).
- ❌ Ne **PAS** sanitize en client only — toujours en serveur (client = UX, serveur = source de vérité).
- ❌ Ne **PAS** retourner les champs sensibles dans `GET /api/profile/me` (pushSubscription = fingerprint device, fuite réelle).
- ❌ Ne **PAS** autoriser `photoUrl` externe (URL Imgur, etc.) — bypass CSP + fuite IP via referer + risque hotlink.
- ❌ Ne **PAS** régénérer un avatar à chaque render (mémoizer le composant `<UserAvatar>` avec `React.memo`).
- ❌ Ne **PAS** mélanger PATCH profil et PATCH preferences notifs (séparation stricte — story 5.4 a son propre endpoint).
- ⚠️ Lazy-import `marked` au focus du textarea bio (~ 30 kB économisés au LCP initial).
- ⚠️ Si `sharp` ne marche pas dans le runtime CF Pages → switch vers `@cf-wasm/photon` ; documenter le ADR.

### Project Structure Notes

```
app/api/profile/
  me/route.ts                                  (nouveau — GET + PATCH)
  photo/route.ts                               (nouveau — POST multipart)
app/(frontend)/parametres/profil/
  page.tsx                                     (nouveau — Server)
  profile-form.tsx                             (nouveau — Client)
  photo-uploader.tsx                           (nouveau)
  bio-editor.tsx                               (nouveau)
  custom-fields-editor.tsx                     (nouveau)
  save-indicator.tsx                           (nouveau)
components/user/
  user-avatar.tsx                              (nouveau — composant partagé)
lib/profile/
  profile-schema.ts                            (Zod)
  serialize-profile.ts
  sanitize-bio.ts
  custom-field-labels.ts
lib/forms/
  use-auto-save.ts                             (nouveau — réutilisable)
docs/architecture/profile-page.md              (nouveau)
docs/decisions/ADR-012-bio-textarea-pas-lexical.md
docs/decisions/ADR-013-auto-save-profil.md
tests/unit/lib/profile/*.test.ts
tests/integration/profile-flow.test.ts
tests/e2e/profile-edit.spec.ts
```

### References

- [Source: collections/Utilisateurs.ts] — champs nom, paroisse, photoUrl, photoSaintSlug, bio, champsCustom déjà présents.
- [Source: docs/architecture/access-control.md] — règles RBAC.
- [Source: lib/auth/getCurrentUser.ts] — récupération session.
- [Source: lib/rate-limit/kv.ts] — rate-limit Cloudflare KV.
- [Source: collections/AuditLogs.ts] — schéma audit.
- [Source: design.md — Aura - Curation Flow] — couleurs et tokens.
- [Source: CLAUDE.md — A11y AAA, performance navbar non-affectée].
- [Source: Story 5.4 — pattern auto-save debounce].

### Library/Framework Requirements

- `react-hook-form` + `@hookform/resolvers` (à ajouter si absent — justifier : 12 kB gzip, ergonomique).
- `marked` (~ 30 kB, lazy-import).
- `sanitize-html` (déjà présent — ModerationTickets l'utilise).
- `sharp` (à vérifier compat CF Pages Node 20).
- `file-type` (~ 4 kB).
- Pas d'autre dépendance.

### Testing Requirements

- Vitest unit + integration.
- Playwright Chromium + Mobile Chrome (Mobile pour vérifier drag&drop fallback).
- axe-playwright AAA.
- Coverage ≥ **85 %** sur `lib/profile/*` et API routes.

## Security Requirements

- **Anti-XSS** strict via sanitize-html partout où on accepte de l'input texte (bio, custom values).
- **Anti-SSRF** : `photoUrl` validée par regex Supabase Storage uniquement (pas de fetch sur l'URL côté serveur).
- **Anti-IDOR** : `PATCH /api/profile/me` opère uniquement sur `req.user.id` ; **ignorer** tout id passé dans le body.
- **Anti-escalade** : Zod strict, refuse `role`, `verifie`, `email`, `supabase_uid`, `paroissesContrib`. Test dédié.
- **Upload sécurisé** : magic bytes, taille, dimensions, MIME whitelist.
- **CSRF** : POST/PATCH vérifient `Origin` header (helper existant `lib/security/check-origin.ts` — à créer si absent).
- **Rate-limit** : KV-based, jamais in-memory.
- **Audit** : toute modif loggée + IP anonymisée.
- **RGPD** : exposer dans `docs/architecture/profile-page.md` la liste exhaustive des champs collectés + finalité.

## Performance Budget

- GET `/api/profile/me` p95 ≤ **80 ms**.
- PATCH `/api/profile/me` p95 ≤ **150 ms** (hors sharp).
- POST `/api/profile/photo` p95 ≤ **2.5 s** (incl. sharp).
- LCP page mobile ≤ **1.6 s**.
- Bundle page client ≤ **22 kB gzip** (marked lazy-loaded).
- `<UserAvatar>` SSR ≤ **2 ms** (composant pur, mémoizable).

## Observability Requirements

- Pino logs :
  - `profile.read` `{ userId, durationMs }` (debug).
  - `profile.update` `{ userId, changedFields: string[], durationMs }`.
  - `profile.photo_upload` `{ userId, sizeBytes, mimeType, durationMs, success }`.
  - `profile.photo_remove` `{ userId }`.
  - `profile.saint_slug_unverified` `{ userId, slug }` (warning, en attendant story 6.2).
- Plausible : `Profile Edited`, `Profile Photo Uploaded`, `Profile Photo Removed`.
- Sentry capture 5xx + erreurs sharp.
- Dashboard Grafana (si déjà existant) : taux upload OK vs KO sur 7j.

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur, 0 warning
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] `gitleaks` 0 secret

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **85 %** sur `lib/profile/*`, `app/api/profile/*`, `components/user/user-avatar.tsx`.
- [ ] Playwright : 6 cas + axe AAA pass.
- [ ] Test `sharp` fonctionne en build CF Pages (sinon ADR fallback documenté).

**A11y**
- [ ] axe AAA 0 violation.
- [ ] Navigation clavier 100 %.
- [ ] aria-live save-indicator vérifié.
- [ ] Focus ring visible et contraste 7:1.

**Performance**
- [ ] Bundle ≤ 22 kB gzip (rapport bundle-analyzer en PR).
- [ ] LCP mesuré ≤ 1.6 s en Lighthouse mobile.
- [ ] Navbar 60fps maintenu pendant ouverture page (test fps story 1.11 inclut /parametres/profil).
- [ ] `marked` confirmé lazy-loaded (rapport bundle).

**Sécurité**
- [ ] Test : PATCH `role` → 422.
- [ ] Test : PATCH `photoUrl` externe → 422.
- [ ] Test : upload `.exe` renommé `.png` → 415.
- [ ] Test : XSS bio sanitized.
- [ ] Rate-limit vérifié.
- [ ] CSP : pas de nouvelle violation.

**Architecture**
- [ ] ADR Lexical vs textarea.
- [ ] ADR auto-save profil.
- [ ] `docs/architecture/profile-page.md` complet.
- [ ] `<UserAvatar>` unique dans le repo (audit grep — pas de duplicate).

**Documentation**
- [ ] PR : capture page mobile + desktop + dark + light + upload preview.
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
