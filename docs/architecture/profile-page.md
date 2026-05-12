# Page profil utilisateur

## Vue d'ensemble

La page `/parametres/profil` permet à un utilisateur connecté de consulter et modifier ses informations publiques :

- Nom complet
- Bio (500 caractères max, markdown léger)
- Paroisse principale
- Photo de profil (upload ou saint)
- Champs personnalisés (8 max)
- Lecture seule : email, rôle, date d'inscription

## Architecture

### Server component (`page.tsx`)

- Récupère l'utilisateur via `getCurrentUser()`
- Charge la liste des paroisses via `unstable_cache` (revalidation 1h)
- Passe le profil sérialisé (`serializeProfile`) au client
- Redirige vers `/connexion` si non authentifié

### Client components

| Composant                  | Rôle                                                                        |
| -------------------------- | --------------------------------------------------------------------------- |
| `profile-form.tsx`         | React Hook Form + `useAutoSave` pour sauvegardeb debounce                   |
| `bio-editor.tsx`           | Textarea avec compteur et indication markdown                               |
| `photo-uploader.tsx`       | Drag & drop, validation taille/type, preview                                |
| `custom-fields-editor.tsx` | Ajout/suppression de champs clé/valeur                                      |
| `save-indicator.tsx`       | État de sauvegarde (`idle` / `saving` / `saved` / `error`) avec `aria-live` |
| `UserAvatar`               | Fallback initiales sans accents, gestion d'erreur image                     |

### API endpoints

- `GET /api/profile/me` : retourne le profil filtré (`ProfileMe`)
- `PATCH /api/profile/me` : mise à jour partielle avec :
  - Validation Zod (`profileUpdateSchema`)
  - Anti-escalade (pas de modification de `role`, `verifie`, etc.)
  - Rate-limit 30 req / 60 s
  - Audit log idempotent (seuls les champs modifiés sont journalisés)
  - Sanitization bio via `sanitizeBio` (sanitize-html)
  - Validation champs custom via `validateCustomFields`
- `POST /api/profile/photo` : upload photo avec :
  - Validation magic bytes (`file-type`)
  - Resize 512×512 WebP (`sharp`)
  - Upload Supabase Storage
  - Rate-limit 5 req / 5 min

### Schéma de données

```ts
interface ProfileMe {
  id: number
  supabaseUid: string
  email: string
  nom: string
  photoUrl: string | null
  photoSaintSlug: string | null
  paroisse: { id: number; slug: string; nom: string; couleur: string } | null
  bio: string | null
  champsCustom: Record<string, string> | null
  role:
    | 'super-admin'
    | 'pretre'
    | 'contributeur'
    | 'moderateur'
    | 'utilisateur-verifie'
    | 'utilisateur'
  verifie: boolean
  paroissesContrib: { id: number; slug: string; nom: string }[]
  acceptedCguVersion: string | null
  createdAt: string
}
```

### Sérialisation

`lib/profile/serialize-profile.ts` normalise :

- `paroisse` : relation number → objet `{ id, slug, nom, couleur }`
- `paroissesContrib` : filtre les relations numériques, extrait les objets
- `champsCustom` : normalise en `Record<string, string>`
- Valeurs par défaut (`couleur` → `#7A9E7E`, `verifie` → false)

## Sécurité

- **Anti-escalade** : whitelist explicite des champs modifiables dans `PATCH`
- **Sanitization** : `sanitizeBio` nettoie le HTML avec `sanitize-html` (balises autorisées : `p`, `br`, `strong`, `em`, `a` avec `href` vérifié)
- **Rate limiting** : KV-based (`checkKVRateLimit`)
- **Validation fichiers** : magic bytes + MIME + taille max 3 Mo
- **CSP** : images de profil servies depuis le même domaine (Supabase Storage)

## Performance

- Cache des paroisses : 1 heure (`unstable_cache`)
- Photo resize 512×512 WebP (optimisé pour les avatars)
- Lazy loading image (`loading="lazy"`, `decoding="async"`)
- Debounce auto-save 600 ms

## Accessibilité

- Formulaire avec `aria-labelledby` et `aria-describedby`
- Erreurs de validation liées aux champs via `aria-invalid` et `aria-describedby`
- Indicateur de sauvegarde avec `aria-live="polite"`
- Drag & drop photo avec fallback clavier (`<input type="file">` caché + `<label>`)

## Tests

| Type | Fichier                                        | Couverture                                    |
| ---- | ---------------------------------------------- | --------------------------------------------- |
| Unit | `tests/unit/api/profile/me.test.ts`            | GET, PATCH, validation, rate-limit, audit log |
| Unit | `tests/unit/api/profile/photo.test.ts`         | Upload, MIME, taille, succès                  |
| Unit | `tests/unit/components/user-avatar.test.tsx`   | Fallback initiales, erreur image              |
| Unit | `tests/unit/lib/profile/sanitize-bio.test.ts`  | HTML autorisé, XSS rejeté                     |
| Unit | `tests/unit/lib/profile/custom-fields.test.ts` | Clés snake_case, limites                      |
| E2E  | `tests/e2e/profil.spec.ts`                     | Navigation, modification, upload, a11y        |
