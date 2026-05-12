# Runbook — Incidents de modération

## Vague de spam

### Détection

- Plusieurs tickets `spam` en attente en moins de 10 minutes.
- Compteur commentaires flaggés augmente brutalement.

### Procédure

1. Aller sur `/admin/moderation?tab=signalements`.
2. Filtrer par motif = `spam`.
3. Sélectionner les tickets liés à la vague.
4. **Résoudre en masse** (batch) avec action = `Supprimer contenu`.
5. Identifier l'auteur commun et le **suspendre 24h** via `/api/moderation/suspend-user`.
6. Si récidive → suspension permanente (durationHours = 876000 = 100 ans).
7. Notifier super-admin via le canal interne.

## Compte compromis

### Détection

- Messages / annonces anormaux d'un utilisateur historiquement conforme.
- Signalements multiples sur un compte ancien.

### Procédure

1. Ouvrir le ticket de signalement.
2. Vérifier l'historique de l'utilisateur (onglet Comptes).
3. **Suspendre immédiatement** le compte (pas de warning — urgence).
4. Envoyer un email à l'utilisateur via l'adresse enregistrée.
5. Si l'utilisateur répond et confirme la compromission → réinitialiser mot de passe + lever suspension.
6. Sinon, super-admin évalue la suppression définitive (story 6.7).
