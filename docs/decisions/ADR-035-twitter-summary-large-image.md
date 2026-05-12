# ADR-035 : Pourquoi `summary_large_image` Twitter Card et pas `summary`

## Contexte

Twitter (X) supporte plusieurs types de cards :

- `summary` — image 1:1 (144×144 min), titre + description compact
- `summary_large_image` — image 2:1 (300×157 min, idéalement 1200×630), plus visible dans le timeline

## Décision

Utiliser `summary_large_image` sur **toutes** les pages publiques.

## Rationale

- **Visibilité** : la card large occupe 2× plus d'espace vertical dans le timeline Twitter, augmentant le taux de clic.
- **Unification OG/Twitter** : nos images OG sont déjà en 1200×630 (ratio 1.91:1), parfaitement compatibles avec `summary_large_image`.
- **Pas de coût additionnel** : pas besoin de générer des images carrées séparées.

## Conséquences

- Si une image est absente, Twitter affiche un placeholder gris. On s'assure donc qu'un fallback OG image est toujours présent via `Branding.ogDefaultImageUrl`.
- `twitter:site` est omis tant qu'un handle officiel n'est pas confirmé par le diocèse.
