# Validation SEO — Rich Results & JSON-LD

**Statut** : ⏳ à exécuter avant deploy production (Epic 9)
**Outils** :

- Google Rich Results Test — https://search.google.com/test/rich-results
- Schema.org Validator — https://validator.schema.org
- Twitter Card Validator — https://cards-dev.twitter.com/validator (legacy, retiré ; cf. preview Slack ou WhatsApp à la place)
- Facebook Sharing Debugger — https://developers.facebook.com/tools/debug/

## Procédure (à exécuter sur l'URL preview Cloudflare avant prod)

Pour chaque URL ci-dessous :

1. Coller dans Rich Results Test.
2. Capturer un screenshot du verdict (✅ valid ou ⚠️ warning).
3. Si warning : noter le type (manquant : `image`, `author`, etc.) et corriger dans `lib/seo/schema/*` ou métadonnée.
4. Refaire un round jusqu'à 0 erreur.

## URLs à valider (preview → prod)

| #   | URL                                           | Schémas attendus                                           | Statut |
| --- | --------------------------------------------- | ---------------------------------------------------------- | ------ |
| 1   | `/`                                           | Organization + Website + (Church si paroisse sélectionnée) | ⏳     |
| 2   | `/paroisses/bethleem`                         | Church + Breadcrumb                                        | ⏳     |
| 3   | `/equipe`                                     | ItemList + Breadcrumb                                      | ⏳     |
| 4   | `/equipe/<slug-pretre>`                       | Person + Breadcrumb                                        | ⏳     |
| 5   | `/demarches`                                  | ItemList + FAQPage + Breadcrumb                            | ⏳     |
| 6   | `/demarches/bapteme`                          | Article + FAQPage + Breadcrumb                             | ⏳     |
| 7   | `/annonces/<slug>` (échantillon)              | BlogPosting + Breadcrumb                                   | ⏳     |
| 8   | `/prier/homelies/<slug>` (échantillon)        | Article + Breadcrumb                                       | ⏳     |
| 9   | `/communaute/calendrier/<slug>` (échantillon) | Event + Breadcrumb                                         | ⏳     |

## Archive des résultats

Stocker les screenshots dans `docs/seo/screenshots/` (à créer) avec nommage `<route>-<date>.png`.

## Erreurs récurrentes connues

- **`og:type: 'event'` cast `as any`** : Next.js Metadata type ne supporte officiellement que `'website' | 'article'`. Le cast en `as any` permet le runtime correct mais n'est pas typesafe (tech-debt à reprendre quand Next.js élargit le type).
- **Image manquante** : pour les routes sans hero image (équipe membre sans `avatar`, démarche sans illustration), le fallback `branding.ogDefaultImageUrl` doit être configuré dans `Settings.branding`.
- **Mixed content** : `ensureHttpsImage()` filtre déjà les `http://` mais ne tente pas de réécrire — si un upload CMS arrive en http, l'image est juste omise.
