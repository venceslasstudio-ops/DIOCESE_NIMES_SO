# Architecture — Dashboard de modération

## Vue d'ensemble

Le dashboard de modération est une **custom view Payload** accessible à `/admin/moderation`. Il centralise toutes les actions de modération en un seul écran, évitant la navigation entre 5+ collections.

## Permissions

Accès réservé aux rôles : `super-admin`, `pretre`, `moderateur`.
Vérification faite à deux niveaux :

- **Page** (`app/(payload)/admin/moderation/page.tsx`) : redirect côté serveur si non autorisé.
- **API** : chaque endpoint vérifie le rôle via Payload.

## Onglets

| Onglet               | Source                            | Actions principales        |
| -------------------- | --------------------------------- | -------------------------- |
| Signalements         | `moderation-tickets` (Payload)    | Prendre, Résoudre, Rejeter |
| Commentaires flaggés | `annonce_commentaires` (Supabase) | Approuver, Supprimer       |
| Comptes à vérifier   | `utilisateurs` (Payload)          | Vérifier, Suspendre        |
| Contenus signalés    | Annonces / Missions (Payload)     | Cacher, Supprimer          |
| Audit                | `audit-logs` (Payload)            | Lecture + export CSV       |

## Workflow ticket (état machine)

```
en_attente → [Prendre en charge] → en_traitement → [Résoudre] → resolu
                                              → [Rejeter] → rejete
```

L'assignation automatique du modérateur se fait via le hook `beforeChange` de la collection `ModerationTickets`.

## Système warnings / suspensions

- `warningsCount` : nombre d'avertissements cumulés.
- `suspendedUntil` : date de fin de suspension.
- **Seuil auto** : 3 warnings → suspension 24h automatique.
- **Suspension** : l'utilisateur peut lire mais ne peut pas commenter / poster / réagir.
- **Levée** : super-admin uniquement via `POST /api/moderation/lift-suspension`.

## Composants clés

- `moderation-shell.tsx` — layout + tabs URL + compteurs SWR (polling 60s).
- `signalements-tab.tsx` — table + filtres + pagination + actions rapides.
- `commentaires-tab.tsx` — liste Supabase avec actions.
- `comptes-tab.tsx` — table utilisateurs non vérifiés.
- `audit-tab.tsx` — table audit + export CSV.

## Keyboard shortcuts (TODO v2)

- `J/K` : naviguer entre tickets.
- `Enter` : ouvrir drawer.
- `R` : résoudre ticket courant.
- `X` : rejeter ticket courant.
- `Esc` : fermer drawer.
- `?` : panneau d'aide.

## Structure des fichiers

```
app/(payload)/admin/moderation/page.tsx
app/api/admin/moderation/counts/route.ts
app/api/admin/moderation/signalements/route.ts
app/api/admin/moderation/signalements/action/route.ts
app/api/admin/moderation/commentaires/route.ts
app/api/admin/moderation/commentaires/action/route.ts
app/api/admin/moderation/comptes/route.ts
app/api/admin/moderation/comptes/action/route.ts
app/api/admin/moderation/audit/route.ts
app/api/admin/moderation/audit/export.csv/route.ts
app/api/moderation/warn-user/route.ts
app/api/moderation/suspend-user/route.ts
app/api/moderation/lift-suspension/route.ts
components/admin/moderation/moderation-shell.tsx
components/admin/moderation/signalements-tab.tsx
components/admin/moderation/commentaires-tab.tsx
components/admin/moderation/comptes-tab.tsx
components/admin/moderation/audit-tab.tsx
lib/moderation/can-moderate.ts
lib/moderation/warnings.ts
lib/moderation/suspensions.ts
lib/moderation/aggregate-stats.ts
lib/moderation/action-on-content.ts
emails/moderation-warning.tsx
emails/moderation-suspension.tsx
```
