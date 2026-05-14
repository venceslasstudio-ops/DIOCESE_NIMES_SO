# ADR-049 : Budgets de performance Lighthouse CI

## Statut

**Accepté** — 2026-05-13

## Contexte

La PWA `nimes-sud.catholique.fr` cible un public majoritairement sur Android entrée de gamme (Mali GPU, 2 Go RAM, connexion 4G dégradée). Avant le lancement, il est critique de garantir une expérience fluide et de prévenir toute régression de performance post-launch.

## Décision

Mettre en place **Lighthouse CI** comme guard principal de performance, avec des budgets stricts et un blocage de PR en cas de régression.

## Options considérées

| Option               | Avantages                                                        | Inconvénients               | Verdict        |
| -------------------- | ---------------------------------------------------------------- | --------------------------- | -------------- |
| Lighthouse CI        | Gratuit, open-source, intégration GHA mature, assertions natives | Nécessite configuration     | ✅ **Retenu**  |
| WebPageTest          | Runs sur device physique réel (Moto G4)                          | Gratuit limité, latence run | Complémentaire |
| SpeedCurve / Calibre | Dashboards riches, alerting                                      | ~100 €+/mois, hors budget   | ❌ Rejeté      |
| Sentry Performance   | RUM en production                                                | Pas un guard pré-merge      | ❌ Hors scope  |

## Seuils choisis

| Catégorie      | Seuil | Justification                                           |
| -------------- | ----- | ------------------------------------------------------- |
| Performance    | ≥ 90  | Cible CLAUDE.md : mobile-first, Android entrée de gamme |
| Accessibility  | ≥ 95  | WCAG AA requis, score Lighthouse a11y partiel           |
| Best Practices | ≥ 95  | Bonnes pratiques web modernes                           |
| SEO            | ≥ 95  | Référencement paroisses essentiel                       |
| PWA            | ≥ 90  | PWA installable, critères minimum                       |

## Simulation

- **Preset** : `mobile` (CPU throttling 4×, Slow 4G)
- **Device** : Moto G Power (équivalent Xiaomi Redmi 9A)
- **Network** : 1.6 Mbps down, 750 Kbps up, 150 ms RTT
- **Justification** : Profil dominant du bassin de paroissiens (Nîmes Sud-Ouest, hétérogénéité matérielle forte)

## URLs auditées (8)

Les 4 hubs principaux + 4 sous-pages clés :

1. `/` — Accueil
2. `/prier` — Hub Prier
3. `/prier/homelies` — Homélies
4. `/prier/intentions` — Intentions
5. `/communaute/calendrier` — Calendrier
6. `/communaute/annonces` — Annonces
7. `/dons` — Donations
8. `/demarches` — Démarches

**Justification 8 URLs** : Couverture maximale sans allonger le pipeline (> 5-7 min acceptable). Moins = pages critiques non couvertes ; plus = CI trop lent.

## Fréquence d'audit

| Trigger                          | Fréquence                                 |
| -------------------------------- | ----------------------------------------- |
| `pull_request` (paths concernés) | Sur chaque PR                             |
| `schedule` nightly               | Tous les jours à 03:00 UTC (04-05h Paris) |

## Blocage PR

- Score perf < 90 sur toute URL → **error**
- Régression > 5 pts vs base → **error**
- Régression bundle JS > 5% → **error**

## Conséquences

- Workflow `.github/workflows/lighthouse-ci.yml` créé
- Config `lighthouserc.json` + `lighthouse/budgets.json` versionnés
- Rapports HTML/JSON committés dans `docs/audits/lighthouse/`
- Runbook `docs/runbooks/perf-regression.md` pour guide d'urgence

## Liens

- Story 9.2 : Audit Lighthouse mobile
- CLAUDE.md : Performance critique + mobile-first
- [Lighthouse CI docs](https://github.com/GoogleChrome/lighthouse-ci)
