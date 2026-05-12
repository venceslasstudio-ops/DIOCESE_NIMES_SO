# ADR-031 : Pourquoi onboarding obligatoire pour CGU mais paroisse skippable

## Contexte

Story 7.3 définit un onboarding à 4 écrans. Deux d'entre eux ont des contraintes opposées :

- Écran 2 (paroisse) : l'utilisateur peut "Passer" et revenir plus tard
- Écran 4 (CGU/Confidentialité) : **pas de skip**, car c'est un prérequis légal

## Décision

**CGU + Politique de Confidentialité = obligatoire**  
**Choix de paroisse = skippable**

## Justification

### RGPD / Obligations légales

L'article 6(1)(b) du RGPD exige un contrat/licéité pour le traitement des données. L'acceptation des CGU et de la Politique de Confidentialité est la base légale du service. Sans acceptation :

- Pas de consentement valide
- Exposition légale du diocèse
- Impossibilité de stocker des données personnelles (email, paroisse, préférences)

### UX / Paroisse skippable

Le choix de paroisse n'est pas une condition d'utilisation du service. L'utilisateur peut :

- Voir le contenu de toutes les paroisses via le sélecteur "Toutes"
- Choisir sa paroisse plus tard dans `/parametres`
- Recevoir un rappel visuel sur la home tant que `paroisse === null`

Forcer le choix immédiat crée friction inutile et abandon.

## Conséquences

- Middleware redirect pour utilisateurs sans CGU acceptées
- Page home affiche un sélecteur visible + banner "Continue ton onboarding" si paroisse null
- `localStorage.onboardingSkipped` est purement UX, pas de vérité métier
- Audit log à chaque complétion pour traçabilité légale

## Rejeté

- **Modale embed CGU dans l'onboarding** : non, nouvel onglet obligatoire (transparence)
- **Skip avec acceptation partielle** : non, les 2 documents doivent être acceptés ensemble
- **Stockage skip en DB** : non, état client uniquement
