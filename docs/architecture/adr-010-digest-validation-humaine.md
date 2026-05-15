# ADR-010 — Validation humaine obligatoire du digest hebdomadaire

**Date :** 2026-05-11
**Statut :** Accepté
**Décideurs :** Équipe Nîmes Sud-Ouest

## Contexte

Le digest hebdomadaire est envoyé chaque mercredi à ~2000 abonnés. Une erreur (contenu mal modéré, bug de formatage, lien cassé) serait visible par toute la communauté et difficilement réparable (l'email est déjà dans les boîtes).

## Décision

**La validation humaine est obligatoire** avant l'envoi de masse. Le flow est :

1. 18h00 : composition + envoi pilote à un petit groupe (super-admins + prêtres)
2. Fenêtre 18h–21h : relecture humaine
3. 21h00 : envoi de masse seulement si `status = validated`

Par défaut, `digestAutoValidateAfterHours = 0` = validation strictement humaine. L'auto-validation peut être activée via Settings si l'équipe fait confiance au pipeline, mais le défaut est conservateur.

## Raisons

### Qualité éditoriale

Le digest agrège du contenu créé par des contributeurs de niveaux variés. Une relecture humaine garantit le ton, l'orthographe et la pertinence.

### Légal / RGPD

Envoyer un email à 2000 personnes sans vérification expose à des risques RGPD si des données personnelles mal anonymisées (vie paroissiale) se retrouvent dans le digest.

### Confiance communautaire

La communauté catholique est sensible. Un message inapproprié détruirait la confiance des fidèles et des prêtres qui utilisent l'application.

## Alternatives rejetées

- **Envoi automatique sans validation** : trop risqué avec contenu UCG (User-Generated Content).
- **Validation en CMS uniquement** : trop lent, ne permet pas de voir l'email rendu tel qu'il sera reçu.
- **Envoi avec lien « annuler après » dans l'email** : le mal est déjà fait si l'email part.

## Conséquences

- Les prêtres et super-admins doivent être disponibles le mercredi entre 18h et 21h.
- Si personne ne valide, le digest n'est pas envoyé cette semaine (pas de perte — il sera inclus dans la semaine suivante).
- `digestAutoValidateAfterHours > 0` peut être activé via Settings si l'équipe rédaction fait confiance à la chaîne de modération automatique.
