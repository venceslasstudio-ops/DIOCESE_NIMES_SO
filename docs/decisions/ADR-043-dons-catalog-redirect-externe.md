# ADR-043 : Page Dons — TS catalog + redirection externe (pas de paiement in-app)

## Contexte

L'application doit proposer une page de dons claire et éthique, sans recréer une infrastructure de paiement complexe.

## Décision

- Catalogue statique TypeScript (`lib/dons/catalog.ts`) pour les 6 canaux.
- Redirection externe vers `donnons-gard-catholique.fr` (plateforme officielle du diocèse).
- Pas de paiement in-app (Stripe, iframe, etc.).

## Justification

1. Le diocèse dispose déjà d'une plateforme de dons certifiée (reçus fiscaux, comptabilité).
2. Stripe + reçu fiscal + comptabilité = projet entier hors MVP.
3. Traçabilité et conformité assurées côté plateforme externe.

## Conséquences

- Les dons transitent par une tierce partie certifiée.
- Aucune donnée bancaire n'est traitée par l'application.
- L'ajout d'un canal nécessite une PR (modification du catalogue TS).

## Alternatives rejetées

- **Stripe in-app** : trop complexe, nécessite certification PCI + gestion des reçus fiscaux.
- **Iframe plateforme externe** : risque CSP + UX dégradée + sécurité moindre.
