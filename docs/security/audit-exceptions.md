# Exceptions d'audit dépendances

> Document produit par story 9.4

## Règle

`pnpm audit --prod --audit-level=high` doit retourner **0 finding**.
Toute exception doit être justifiée ici avec un plan de remédiation et une deadline.

## Tableau des exceptions

| CVE                         | Package | Version | Sévérité | Raison | Plan de remédiation | Deadline |
| --------------------------- | ------- | ------- | -------- | ------ | ------------------- | -------- |
| _Aucune exception en cours_ | —       | —       | —        | —      | —                   | —        |

## Processus

1. Si `pnpm audit` découvre une vulnérabilité high/critical :
   - Vérifier si un patch/minor existe.
   - Si oui : PR de mise à jour sous 24 h.
   - Si non : évaluer le workaround et documenter l'exception ci-dessus.
2. Renovate surveille les dépendances (config story 1.13).
