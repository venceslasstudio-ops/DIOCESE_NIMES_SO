# ADR-055 — Politique de conservation 12 mois + chiffrement GPG + propagation GDPR

## Contexte

La conformité RGPD impose des contraintes sur :

- Durée de conservation des données personnelles.
- Droit à l'oubli (effacement complet).
- Sécurité (chiffrement des données sensibles).

## Décision

### Conservation

| Type                  | Durée max               | Justification                          |
| --------------------- | ----------------------- | -------------------------------------- |
| Backups quotidiens    | 30 jours                | Récupération accidentelle courte terme |
| Backups hebdomadaires | 28 jours (4 samedis)    |
| Backups mensuels      | 12 mois                 | Obligation légale de conservation + DR |
| Au-delà de 12 mois    | Suppression automatique | RGPD — pas de conservation indéfinie   |

### Chiffrement

Tous les backups exportés (Postgres, Storage, Auth) sont **chiffrés GPG** avant stockage.

- Clé publique dans le repo.
- Clé privée hors déploiement (1Password).
- Pas de backup en clair dans Supabase Storage.

### Propagation des suppressions (droit à l'oubli)

Quand un user demande l'effacement (story 6.x) :

1. **Suppression immédiate** en base (anonymisation ou hard delete).
2. **Pas de re-traitement des backups existants** : coût prohibitif, accepté légalement.
3. La donnée disparaît **définitivement à expiration du dernier backup** (≤ 12 mois).
4. Documenté explicitement dans la politique de confidentialité.

Pour les rares cas "effacement immédiat absolu" :

- Procédure manuelle exceptionnelle : déchiffrement → édition → re-chiffrement.
- Documentée mais découragée (risque d'erreur, coût élevé).

## Conséquences

- **Positives** : Conformité RGPD, documentation claire pour les users, pas de complexité inutile.
- **Négatives** : Données d'un user supprimé peuvent persister jusqu'à 12 mois dans les backups (mitigé par le chiffrement et l'accès restreint).
- **Communication** : Mentionner la durée de 12 mois dans la politique de confidentialité.

## Références

- RGPD Article 17 (droit à l'effacement)
- RGPD Article 5(1)(e) (conservation limitée)
- Story 6.7 (suppression compte + export RGPD)
- Story 9.5 (backup/restore)
