# Story 1.8 : Collection Medias + Supabase Storage adapter

Status: ready-for-dev

## Story

En tant que **contributeur**,
je veux **uploader des images, des fichiers audio (homélies) et des PDF (documents groupes) dans le CMS, avec compression auto, conversion WebP/AVIF et stockage sur Supabase Storage**,
afin que **les contenus visuels soient performants sur mobile, libres de contraintes de stockage local, et accessibles via CDN**.

## Acceptance Criteria

1. **AC-1** Collection `Medias` (`slug: 'medias'`) dans `collections/Medias.ts`, configurée avec `upload: true`, conforme aux limites Supabase free tier (1 Go).
2. **AC-2** Adapter `@payloadcms/storage-s3` configuré pour pointer sur Supabase Storage (S3-compatible API) :
   - Endpoint : `https://[ref].supabase.co/storage/v1/s3`
   - Region : `eu-west-3` (ou la région du projet Supabase)
   - Credentials : `S3_ACCESS_KEY_ID` + `S3_SECRET_ACCESS_KEY` (générés depuis Supabase Dashboard → Project Settings → Storage → S3 Access Keys)
   - Bucket : `medias` (public read, authenticated write)
3. **AC-3** Champs Medias :
   - `alt` text required (accessibilité — WCAG AAA)
   - `caption` text optional
   - `category` select `[image-annonce, image-evenement, audio-homelie, pdf-groupe, photo-paroisse, photo-vie-paroisse, autre]` required (utile pour filtres + quotas)
   - `paroisse` relation → paroisses optional (rattacher à une paroisse pour les access control)
   - `uploadedBy` relation → utilisateurs (auto-rempli)
   - `uploadedAt` date (auto)
4. **AC-4** Configuration `imageSizes` (Sharp) pour les images :
   ```
   thumbnail: 200×200 crop center, format webp 80
   card:      400×300 crop center, format webp 85
   feature:   800×600 fit-cover, format webp 88
   hero:      1600×900 fit-cover, format webp 90
   og:        1200×630 fit-cover, format jpeg 85 (Open Graph compat)
   ```
5. **AC-5** Types MIME autorisés :
   - Images : `image/jpeg, image/png, image/webp, image/avif, image/svg+xml` (SVG sanitized via DOMPurify)
   - Audio : `audio/mpeg, audio/mp4, audio/wav, audio/ogg`
   - PDF : `application/pdf`
   Taille max : 10 Mo image, 50 Mo audio, 20 Mo PDF (configurable via env)
6. **AC-6** Hook `beforeChange` :
   - Sanitize SVG via `dompurify` + `jsdom`
   - Reject MIME non autorisé
   - Auto-fill `uploadedBy` depuis req.user
7. **AC-7** Access control :
   - `read: () => true` (public — les media URLs sont publiques)
   - `create: ({ req: { user }}) => canDraft(user)` (contributeur+)
   - `update`/`delete` : owner OR canPublish OR canModerate
8. **AC-8** Quotas par paroisse + alerte :
   - Calcul cumulé de la taille des médias par `paroisse` via une vue Postgres
   - Si > 100 Mo, hook `afterChange` notifie super-admin (placeholder : log Logtail)
9. **AC-9** Sanitization SVG : utiliser `dompurify` (config strict, no scripts, no event handlers)
10. **AC-10** Configuration CORS Supabase Storage : autoriser les origines `localhost:3000`, `*.pages.dev`, `nimes-sud.catholique.fr` pour les Range requests (audio/video streaming)
11. **AC-11** Migration générée + types regen.
12. **AC-12** Helper `lib/medias/getMediaUrl.ts(media, size?)` qui résout l'URL CDN avec le bon size (utilise les sizes Sharp pour images, URL directe pour audio/PDF).
13. **AC-13** Test E2E : upload une image via UI admin, vérifier les 5 sizes générées, tester avec une image trop grosse → reject, tester un SVG malicieux (avec `<script>`) → sanitize ou reject.

## Tasks / Subtasks

- [ ] **Task 1 — Configurer Supabase Storage** (AC: #2, #10)
  - [ ] 1.1 Créer bucket `medias` dans Supabase Dashboard → Storage
  - [ ] 1.2 Policies bucket : public read, write authenticated only
  - [ ] 1.3 CORS : autoriser origines (localhost, *.pages.dev, prod)
  - [ ] 1.4 Générer S3 credentials (Settings → Storage → S3 Access Keys)
  - [ ] 1.5 Ajouter au `.env.example` : `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET_MEDIAS`, `SUPABASE_STORAGE_ENDPOINT`

- [ ] **Task 2 — Installer adapter** (AC: #2)
  - [ ] 2.1 `pnpm add @payloadcms/storage-s3`
  - [ ] 2.2 Configurer dans `payload.config.ts` :
    ```ts
    plugins: [
      s3Storage({
        collections: { medias: true },
        bucket: process.env.S3_BUCKET_MEDIAS!,
        config: {
          endpoint: process.env.SUPABASE_STORAGE_ENDPOINT!,
          credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID!,
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
          },
          region: 'eu-west-3',
          forcePathStyle: true,
        },
      }),
    ]
    ```

- [ ] **Task 3 — Définir collection Medias** (AC: #1, #3, #4, #5)
  - [ ] 3.1 Créer `collections/Medias.ts`
  - [ ] 3.2 Configurer `upload: { mimeTypes: [...], imageSizes: [...] }`
  - [ ] 3.3 Champs alt, caption, category, paroisse, uploadedBy, uploadedAt

- [ ] **Task 4 — Hooks** (AC: #6, #8, #9)
  - [ ] 4.1 Hook `beforeValidate` : reject MIME non autorisé
  - [ ] 4.2 Hook `beforeChange` : sanitize SVG (dompurify), auto-fill uploadedBy
  - [ ] 4.3 Hook `afterChange` : check quota paroisse (placeholder log)

- [ ] **Task 5 — Sanitization SVG** (AC: #9)
  - [ ] 5.1 `pnpm add dompurify jsdom`
  - [ ] 5.2 `pnpm add -D @types/dompurify @types/jsdom`
  - [ ] 5.3 Créer `lib/medias/sanitize-svg.ts` : importable côté server uniquement
  - [ ] 5.4 Tests : SVG avec script → script enlevé ; SVG normal → identique

- [ ] **Task 6 — Helper getMediaUrl** (AC: #12)
  - [ ] 6.1 Créer `lib/medias/getMediaUrl.ts`
  - [ ] 6.2 Pour image : retourner URL CDN avec size suffix
  - [ ] 6.3 Pour audio/PDF : retourner URL directe
  - [ ] 6.4 Type guard pour déterminer le type

- [ ] **Task 7 — Migration + types** (AC: #11)
  - [ ] 7.1 `pnpm payload:migrate:create medias`
  - [ ] 7.2 `pnpm payload:migrate`
  - [ ] 7.3 `pnpm payload:generate:types`

- [ ] **Task 8 — Validation E2E manuel** (AC: #13)
  - [ ] 8.1 Upload image 2 Mo via UI admin → vérifier les 5 sizes dans bucket Supabase
  - [ ] 8.2 Upload image 15 Mo → reject
  - [ ] 8.3 Upload SVG avec `<script>alert(1)</script>` → vérifier que le SVG sanitized n'a plus le script
  - [ ] 8.4 Upload PDF 5 Mo → OK
  - [ ] 8.5 Récupérer URL CDN, vérifier accessible publiquement

## Dev Notes

### Pourquoi Supabase Storage et pas Cloudflare R2

- **Cohérence** : DB + Auth + Storage chez le même provider = simplicité opérationnelle.
- **S3-compatible** : adapter Payload officiel (`@payloadcms/storage-s3`) marche tel quel.
- **CDN** : Supabase Storage a un CDN intégré (transformations + cache).
- **Free tier** : 1 Go inclus, suffisant pour 5 paroisses × ~200 Mo/an.

### Sharp vs Cloudflare Image Resizing

Sharp génère les sizes au moment de l'upload (Node, dev). En prod sur Cloudflare Workers, Sharp ne marche pas. Solution :
- **Dev** : Sharp génère les sizes localement
- **Prod** : Sharp tourne en CI lors du build seulement (ou on utilise Supabase Storage Transformations qui sont gratuits — `image_transformation` API)

Pour cette story, on configure Sharp pour le dev. La story 1.13 (CI/CD) configurera Supabase Image Transformations en prod.

### Sécurité SVG

Les SVG peuvent contenir du JS (`<script>`) ou des handlers (`onclick`). On utilise `dompurify` côté server avant stockage. Le payload final est garanti propre.

### Quotas

Le free tier Supabase Storage = 1 Go. Avec 5 paroisses, on alloue ~150 Mo par paroisse + 250 Mo communs. Hook de notification = simple log Logtail au début, dashboard quota en story 6.x.

### Pièges à éviter

- ❌ Ne **PAS** activer le bucket en write public (security : seulement read public, write authenticated)
- ❌ Ne **PAS** stocker les credentials S3 hardcodés
- ❌ Ne **PAS** uploader des fichiers >10Mo sans validation explicite
- ❌ Ne **PAS** servir un SVG sans sanitization

### CORS sur Range requests

Audio/video lecteur HTML5 fait des Range requests. Si CORS ne les autorise pas, le `<audio>` casse silencieusement. Vérifier dans le test E2E avec un audio de 30 Mo (story 3.6).

### References

- [Source: .claude/architecture.md "Schéma de données : Medias", "ADR-02"]
- [Source: .claude/CLAUDE.md "Payload CMS — Uploads"]
- [Source: .claude/PRD.md NFR-01, NFR-02]
- Payload S3 storage : https://payloadcms.com/docs/upload/storage-adapters#s3
- Supabase Storage S3 : https://supabase.com/docs/guides/storage/s3/authentication

### Library/Framework Requirements

- `@payloadcms/storage-s3@^3.x`
- `dompurify@^3.x`, `jsdom@^25`
- `sharp` (déjà installé story 1.3)

### Testing Requirements

- Test unit : `lib/medias/sanitize-svg.ts` (3 cas : safe, with script, with onclick)
- E2E : upload + download + size variants (story 1.18)

## Dev Agent Record

### Agent Model Used
### Debug Log References
### Completion Notes List
### File List
