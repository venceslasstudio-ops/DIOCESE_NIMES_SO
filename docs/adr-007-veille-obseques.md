# ADR-007 — Page Veille obsèques (numéro 24/7)

## Contexte

Besoin exprimé par la pastorale : une page dédiée pour les familles en deuil, avec un numéro de téléphone accessible 24h/24, sans captcha, sans image principale, sans chiffres macabres.

## Décision

Créer une page statique `/veille-obseques` avec :

- Numéro de téléphone injecté depuis un **Payload Global** (`contacts-urgence`)
- Formulaire de contact minimal (nom, téléphone, message optionnel)
- Anti-spam par **honeypot + rate limit** (pas de captcha)
- Intégration footer global + banner sur `/demarches`
- Schema.org `LocalBusiness` pour SEO

## Alternatives considérées

| Alternative                      | Rejetée pour                                                     |
| -------------------------------- | ---------------------------------------------------------------- |
| Captcha Google reCaptcha         | Contrainte pastorale explicite : pas de captcha                  |
| Image principale / bannière      | Contrainte pastorale : pas d'image                               |
| Chiffres statistiques (décès/an) | Contrainte pastorale : pas de chiffres macabres                  |
| Page générée par IA              | Contrainte pastorale : contenu relu obligatoire par un prêtre    |
| Stockage des formulaires en base | RGPD / minimisation : seul l'email est envoyé, rien n'est stocké |

## Conséquences

- **Positives** : Numéro centralisé et modifiable par l'admin sans déploiement. Page sobre et respectueuse.
- **Négatives** : Protection anti-spam limitée (honeypot + rate limit uniquement). Surveillance des logs nécessaire.

## Références

- Story 9.9
- `globals/ContactsUrgence.ts`
- `app/(frontend)/veille-obseques/page.tsx`
