# Open Graph & Twitter Cards

## Politique de chargement par type de page

| Page         | `og:type`   | Image source                 | Fallback   |
| ------------ | ----------- | ---------------------------- | ---------- |
| Home         | `website`   | `Branding.ogDefaultImageUrl` | —          |
| Annonce      | `article`   | `photo.url`                  | default OG |
| Homélie      | `article`   | default OG                   | default OG |
| Événement    | `website`\* | `image.url`                  | default OG |
| Groupe       | `article`   | `image.url`                  | default OG |
| Calendrier   | `website`   | default OG                   | default OG |
| Vie paroisse | `website`   | default OG                   | default OG |

\* Next.js ne supporte pas `event` pour `og:type` nativement ; on utilise `website` en fallback.

## Fallbacks d'images

1. Image spécifique à la page (annonce.photo, evenement.image, etc.)
2. `Branding.ogDefaultImageUrl`
3. Si absente → pas d'image OG (évite le crash)

## Dimensions recommandées

- **OG** : 1200×630 minimum
- **Twitter** : `summary_large_image` (mêmes dimensions)

## Sécurité

- Toutes les images sont validées `https://` avant inclusion
- Pas de fetch externe pour validation (SSRF)
