# Post-Mortem Template

> Story 9.11 — Template reutilisable pour tout incident post-bascule v1.0.0.

---

## Metadata

| Champ            | Valeur            |
| ---------------- | ----------------- |
| Date incident    |                   |
| Detecte par      |                   |
| Duree incident   |                   |
| Severite         | P0 / P1 / P2 / P3 |
| Affecte          |                   |
| Lead post-mortem |                   |

---

## Resume (5 lignes max)

---

## Timeline

| Heure | Evenement             | Source |
| ----- | --------------------- | ------ |
|       | Detection             |        |
|       | Alerte / escalation   |        |
|       | Debut investigation   |        |
|       | Root cause identifiee |        |
|       | Debut resolution      |        |
|       | Resolution confirmee  |        |
|       | Post-mortem demarre   |        |

---

## Root Cause Analysis (5 Whys)

1. **Pourquoi** ... ?
2. **Pourquoi** ... ?
3. **Pourquoi** ... ?
4. **Pourquoi** ... ?
5. **Pourquoi** ... ?

**Root cause finale** :

---

## Impact

| Type                      | Detail |
| ------------------------- | ------ |
| Utilisateurs affectes     |        |
| Donnees perdues           |        |
| Duree d'indisponibilite   |        |
| Fonctionnalites impactees |        |

---

## Detection

- Comment l'incident a-t-il ete detecte ?
- Quel outil a alerte en premier ?
- Delai detection → alerte ?

---

## Resolution

- Quelles actions ont ete prises pour resoudre ?
- Qui a pris la decision ?
- Quels outils ont ete utilises ?

---

## Pourquoi les tests/CI n'ont pas attrape le bug

- Quelle breche dans la couverture de tests ?
- Quelle breche dans le monitoring ?
- Quelle breche dans le processus ?

---

## Action Items Preventifs

| #   | Action | Owner | Deadline | Statut |
| --- | ------ | ----- | -------- | ------ |
| 1   |        |       |          |        |
| 2   |        |       |          |        |
| 3   |        |       |          |        |

---

## Lecons apprises

- Ce qui a bien fonctionne :
- Ce qui a mal fonctionne :
- Ce qu'on ferait differemment :

---

## Ressources

- [production-deploy.md](production-deploy.md)
- [production-rollback.md](production-rollback.md)
- [post-launch-monitoring.md](post-launch-monitoring.md)
