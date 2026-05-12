# ADR-027 — Réversibilité via audit log plutôt que soft-delete partout

## Contexte

La modération implique de masquer ou supprimer du contenu. Il fallait choisir entre :

1. Soft-delete dans chaque collection (`archived`, `deleted_at`, etc.).
2. Hard-delete + journal dans `audit-logs`.
3. **Masquage** (`is_hidden`, `_status: draft`) + **audit log** détaillé.

## Décision

Adopter le **masquage + audit log** comme pattern principal.

## Détail par type de contenu

| Contenu     | Action "supprimer"  | Action "cacher"  | Réversibilité             |
| ----------- | ------------------- | ---------------- | ------------------------- |
| Commentaire | `deleted_at` (soft) | `is_hidden`      | Oui, via audit log        |
| Annonce     | `archived: true`    | `_status: draft` | Oui, via audit log        |
| Mission     | `archived: true`    | `_status: draft` | Oui, via audit log        |
| Compte      | `archived: true`    | `suspendedUntil` | Oui, via levée suspension |

## Pourquoi pas soft-delete partout ?

- **Cohérence** : chaque collection a déjà sa propre sémantique de suppression (annonce = draft, commentaire = deleted_at).
- **Audit** : l'`audit-logs` est INSERT-only et immuable — source de vérité pour toute réversibilité.
- **Performance** : pas besoin d'une colonne `deleted_at` universelle qui handicape les index.

## Pourquoi pas hard-delete ?

- **RGPD** : le hard-delete complique les preuves en cas de litige.
- **Apprentissage** : les tickets résolus restent consultables pour identifier des patterns.
- **Restauration** : un super-admin peut rétablir un contenu masqué par erreur.

## Limites

- L'audit log ne stocke pas le **contenu complet** masqué, seulement le diff. Pour restaurer un commentaire supprimé, il faudrait un backup ou une table dédiée (hors scope v1).
- La restauration n'est pas encore automatisée dans l'UI (TODO v2 : page `/admin/moderation/audit/restore/<id>`).

## Conséquences

- Toute action de modération DOIT créer une entrée `audit-logs`.
- Les endpoints `warn-user`, `suspend-user`, etc. logguent systématiquement.
- Le super-admin est le seul rôle qui peut théoriquement réverser une action (via DB directe ou API future).
