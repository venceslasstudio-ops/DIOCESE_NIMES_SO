# Runbook — Incident sécurité 72 h CNIL

> Document produit par story 9.4

## Phase 1 — Containment (0-1 h)

- [ ] Identifier la nature de l'incident (fuite, intrusion, DDoS, secret exposé, etc.).
- [ ] Si fuite de secrets : rotation immédiate via `scripts/security/rotate-*.ts`.
- [ ] Si compromission active : mettre le site en maintenance mode (`/api/globals/settings`).
- [ ] Alerter l'équipe (lead tech + référent RGPD).
- [ ] Préserver les logs (screenshots, exports Sentry, AuditLog Payload).

## Phase 2 — Qualification (1-24 h)

- [ ] Remplir le registre : `docs/security/incident-register.md`.
- [ ] Évaluer la gravité (matrice impact × probabilité).
- [ ] Déterminer si notification CNIL requise :
  - **Oui** si : données sensibles (art. 9), > 100 personnes, risque élevé pour droits/libertés.
  - **Non** si : incident mineur, aucune donnée sensible, contenu public uniquement.
- [ ] Déterminer si notification utilisateurs requise.

## Phase 3 — Notification (24-72 h)

- [ ] **CNIL** : téléprocédure en ligne, template `docs/legal/templates/cnil-notification.md`.
- [ ] **Utilisateurs** (si risque élevé) : email template ci-dessous.
- [ ] Documenter la preuve d'envoi.

## Phase 4 — Post-incident

- [ ] Postmortem : `_bmad-output/postmortems/<date>-<slug>.md`.
- [ ] Leçons apprises :
- [ ] Durcissements appliqués :
- [ ] Date de revue AIPD si nécessaire :

## Template email notification utilisateurs

```
Objet : [ALERTE] Incident de sécurité — Paroisse Nîmes Sud-Ouest

Bonjour,

Nous avons découvert un incident de sécurité sur la plateforme
paroissiale le [DATE].

Données concernées : [préciser]
Mesures prises : [préciser]
Actions recommandées : [préciser]

Contact : [Email RGPD]

Le référent RGPD
```

## Coordonnées

- **CNIL** : https://www.cnil.fr/fr/notifier-une-violation-de-donnees-personnelles
- **Référent RGPD** : [Nom + Email]
