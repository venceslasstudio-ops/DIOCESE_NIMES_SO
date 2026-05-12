# Validation pastorale — Catalogue Démarches v1.0

**Statut** : ⏳ en attente de relecture pastorale
**Catalogue** : `lib/demarches/catalog.ts` — version `1.0`
**Date d'envoi** : à compléter au moment de l'envoi
**Prêtre référent** : à confirmer avec le diocèse de Nîmes
**Deadline cible** : avant deploy production (Epic 9)

## Procédure

1. **Export markdown** : exécuter `pnpm tsx scripts/export-demarches-md.ts > /tmp/demarches-v1.md` (script à créer si absent — TODO Epic 9).
   En attendant, copier-coller manuellement les 8 démarches depuis `lib/demarches/catalog.ts`.
2. **Envoi par email** au prêtre référent (cc venceslas.studio@gmail.com) :
   - PDF/markdown du catalogue complet.
   - Demander relecture sur 4 axes :
     - **Justesse théologique et liturgique** (formulations sacramentelles correctes).
     - **Ton et accueil** (le tutoiement convient-il ? Pas trop familier ?).
     - **Inclusivité** (formulation neutre vis-à-vis des situations familiales : divorcés, familles recomposées, parents non baptisés, etc.).
     - **Faux pas** (rien qui contredise les normes du diocèse / Code de droit canonique).
3. **Délai de réponse** : 10 jours ouvrés (relance à J+7).
4. **Intégration des retours** : si modifications mineures → patch direct dans `catalog.ts` + bump à `1.1`. Si refonte importante → nouvelle PR avec story dédiée.

## Liste des 8 démarches à valider

1. `bapteme` — Baptême (enfant + adulte)
2. `premiere-communion` — Première communion
3. `confirmation` — Confirmation
4. `confession` — Confession / réconciliation
5. `mariage` — Mariage à l'église
6. `obseques` — Obsèques (sticky banner urgence 24h/24)
7. `premiere-fois` — Première fois à l'église (curieux, retour, conversion)
8. `eveil-foi` — Éveil à la foi des tout-petits

## Réponses du prêtre référent

> _À remplir après réception._

## Décisions prises post-relecture

> _À remplir après intégration._
