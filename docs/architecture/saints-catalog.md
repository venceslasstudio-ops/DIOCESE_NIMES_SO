# Catalogue des avatars saints — Architecture

## Vue d'ensemble

Le catalogue de saints est un fichier TypeScript statique (`lib/avatars/saints-catalog.ts`) qui définit
32 saints minimum disponibles comme avatars de profil. Il est versionné dans le dépôt Git et ne nécessite
aucune requête de base de données à l'exécution.

## Structure des fichiers

```
lib/avatars/
  types.ts              # SaintAvatar, SaintCategorie, ParoisseSlug
  saints-catalog.ts     # SAINTS_CATALOG + SAINTS_BY_SLUG + CATEGORIES
  initials.ts           # Fallback initiales et couleur déterministe
  search.ts             # Recherche fuzzy maison (sans Fuse.js)
components/user/
  saint-avatar.tsx      # Composant Client — affiche un saint par slug
  user-avatar.tsx       # Composant Client — orchestre photo / saint / initiales
public/avatars/saints/
  {slug}.webp           # 256×256 WebP
  {slug}@2x.webp        # 512×512 WebP
  NOTICE.md             # Sources et licences (obligation légale CC-BY-SA-4.0)
scripts/avatars/
  optimize-saints.ts    # CLI — génère les WebP depuis _inbox/saints/{slug}.png
```

## Ajouter un saint

1. **Sourcer l'image** sur Wikimedia Commons — filtre licence ≤ CC-BY-SA-4.0.
   Préférer les œuvres antérieures à 1900 (domaine public assuré).

2. **Placer le fichier source** (PNG/JPG haute résolution) dans `_inbox/saints/{slug}.png`.
   Le dossier `_inbox/` est gitignore.

3. **Lancer le script d'optimisation** :

   ```bash
   npx tsx scripts/avatars/optimize-saints.ts
   ```

   Cela génère `public/avatars/saints/{slug}.webp` et `{slug}@2x.webp` (256×256 et 512×512 q85).

4. **Ajouter l'entrée dans le catalogue** `lib/avatars/saints-catalog.ts` :
   - Choisir un `slug` stable (kebab-case minuscules sans accents).
   - Le `slug` **ne sera jamais renommé** en production sans migration
     des `utilisateurs.photoSaintSlug` concernés (voir procédure ci-dessous).
   - Documenter `source.url` et `source.licence`.
   - Renseigner `altText` descriptif (WCAG AAA).
   - Lister les variantes orthographiques dans `motsCles`.

5. **Mettre à jour `public/avatars/saints/NOTICE.md`** avec la nouvelle entrée.

6. **Ouvrir une PR** avec :
   - Captures des deux images (1x et 2x).
   - Vérification `pnpm typecheck && pnpm test` vert.
   - Review humaine obligatoire (protection de branche story 1.13).

## Politiques de licence

| Licence             | Acceptée | Obligations                              |
| ------------------- | -------- | ---------------------------------------- |
| PD (domaine public) | ✅       | Aucune                                   |
| CC0                 | ✅       | Aucune                                   |
| CC-BY-4.0           | ✅       | Créditer l'auteur dans NOTICE.md         |
| CC-BY-SA-4.0        | ✅       | Créditer + partager sous la même licence |
| CC-BY-NC-\*         | ❌       | Non-commercial uniquement — refusé       |
| Droits réservés     | ❌       | Interdite                                |

## Procédure de renommage d'un slug

> ⚠️ Un slug renommé en production laisse des utilisateurs avec un `photoSaintSlug` invalide.
> Le composant `<SaintAvatar>` gère ce cas par un fallback initiales avec log `saint.slug_unknown`.

1. Ajouter le nouveau slug dans le catalogue (`SAINTS_CATALOG`).
2. Garder l'ancien slug comme **alias** le temps de la migration :
   ```ts
   // Alias de migration — retirer après migration DB
   export const SLUG_ALIASES: Record<string, string> = {
     'ancien-slug': 'nouveau-slug',
   }
   ```
3. Mettre à jour `SAINTS_BY_SLUG` pour inclure l'alias.
4. Exécuter le script de migration :
   ```sql
   UPDATE utilisateurs SET "photoSaintSlug" = 'nouveau-slug'
   WHERE "photoSaintSlug" = 'ancien-slug';
   ```
5. Retirer l'alias après la migration.

## Équilibre genre

Le catalogue doit toujours maintenir au moins **14 femmes / 14 hommes** (géré par le test
`catalog.test.ts#has balanced gender representation`).

## Catégories

| Valeur                 | Label                    | Minimum                 |
| ---------------------- | ------------------------ | ----------------------- |
| `vierge-marie`         | Vierge Marie             | 3                       |
| `apotre`               | Apôtres & disciples      | 3                       |
| `martyr`               | Martyrs                  | 3                       |
| `religieux-religieuse` | Religieux & religieuses  | 3                       |
| `pretre-eveque-pape`   | Prêtres, évêques & papes | 3                       |
| `epoux-laic`           | Époux & laïcs            | 3                       |
| `jeune`                | Jeunes saints            | 3                       |
| `missionnaire`         | Missionnaires            | 3                       |
| `mystique-docteur`     | Mystiques & docteurs     | 3                       |
| `paroissial-local`     | Patrons de nos paroisses | **5** (un par paroisse) |
