# ADR-024 — Messages reçus : résumé vs inclusion complète dans l'export RGPD

## Contexte

L'export RGPD (art. 20) doit inclure les données personnelles du user. Les messages privés sont stockés dans Supabase.

## Problème

- Inclure uniquement les messages envoyés : le user ne peut pas vérifier ce qu'il a reçu.
- Inclure les messages reçus en clair : fuite de la vie privée des autres participants dans un fichier que le user peut partager.

## Décision

**Résumé par défaut** (200 caractères + initiales expéditeur) pour les messages reçus. Inclusion complète uniquement si l'expéditeur a `profileVisibility !== 'private'`.

## Conséquences

- Équilibre entre portabilité RGPD et protection de la vie privée d'autrui.
- Compromis défensif juridiquement.

## V2

Prévoir option « inclure messages reçus en clair » avec :

1. Acceptation explicite du user.
2. Notification aux expéditeurs concernés.
