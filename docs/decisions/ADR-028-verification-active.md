# ADR-028 : Workflow opt-in actif vs auto-verify-tous

## Contexte

Chaque utilisateur inscrit commence avec le rôle `utilisateur` (lecture seule). Pour accéder aux fonctionnalités interactives (commenter, messagerie, événements), il doit être "vérifié".

La question : comment gérer cette vérification ?

## Options considérées

### Option A — Auto-verify à l'inscription

Tout nouvel inscrit est automatiquement vérifié.

- **Avantages** : zéro friction, aucun travail modérateur.
- **Inconvénients** : ouvre la porte aux trolls, spam, faux comptes. Impossible d'avoir une communauté de confiance.
- **Verdict** : ❌ Rejeté. Non viable pour une PWA communautaire.

### Option B — Création manuelle par admin

Seul un super-admin crée les comptes utilisateurs.

- **Avantages** : contrôle total, zéro troll.
- **Inconvénients** : tue la croissance organique, surcharge l'admin, expérience utilisateur terrible (attendre qu'un admin crée son compte).
- **Verdict** : ❌ Rejeté. Non scalable.

### Option C — Workflow opt-in actif (choix retenu)

L'utilisateur **demande** explicitement la vérification. Un modérateur **valide en 1 clic**.

- **Avantages** :
  - Responsabilise l'utilisateur (acte volontaire).
  - Faible charge modérateur (1 clic + contexte lisible).
  - Barrière anti-troll effective sans friction excessive.
  - Scalable (Mastodon, Discourse prouvent le modèle).
- **Inconvénients** : nécessite des modérateurs actifs.
- **Verdict** : ✅ Retenu.

## Décision

Adopter le **workflow opt-in actif** avec les caractéristiques suivantes :

- Formulaire léger : paroisse, nom, "comment on me connaît" (optionnel).
- Timeline visible pour l'utilisateur : reçu → en cours → décision.
- Cooldown 48h après refus (anti-DoS modos).
- Cooldown 14j après 2 refus consécutifs.
- Blocage permanent après 5 refus cumulés (rare, audit manuel).
- Soft delete par `status: 'retire'` (pas de suppression DB).

## Conséquences

- Nouvelle collection `verification-requests`.
- Nouveaux endpoints API sous `/api/verification/*` et `/api/admin/verification/*`.
- Templates email : `verification-pending-*`, `verification-accepted`, `verification-rejected`.
- Le hook `afterChange` sur `utilisateurs` (transition `verifie: false → true`) devient actif (notification + email).
- Le dashboard modération (story 6.8) doit afficher les demandes plutôt que les utilisateurs non vérifiés bruts.

## Références

- Story 6.9 : Workflow vérification compte
- Story 6.8 : Dashboard modération
- Story 1.7 : Collection Utilisateurs + champ `verifie`
