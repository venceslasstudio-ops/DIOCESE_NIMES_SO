# Données des enfants et catéchisme

> Document produit par story 9.4

## Position actuelle

- **La plateforme N'AUTORISE PAS la création de compte par un mineur de moins de 15 ans** (CGU art. X.Y, story 9.1).
- L'inscription catéchisme / profession de foi est faite **par le parent** via son propre compte.
- Aucune donnée d'enfant n'est collectée directement (le nom seul est traité comme donnée parentale).

## Si collecte directe < 15 ans à l'avenir

- Consentement parental obligatoire (workflow à concevoir : vérification email parent + double opt-in).
- Mention spécifique dans la politique de confidentialité.

## Signalement compte mineur détecté

Voir `docs/runbooks/security-incident.md` section "compte mineur".

1. Suspension immédiate du compte.
2. Vérification âge (pièce d'identité sur demande, ou contact parent).
3. Si confirmé < 15 ans : suppression des données sous 72 h.
4. Notification parent par email.
