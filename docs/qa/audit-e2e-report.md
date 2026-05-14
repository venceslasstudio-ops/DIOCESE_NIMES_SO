# Audit E2E Report

> Généré le : 2026-05-14T14:56:37.637Z

## Résumé global

| Métrique                        | Valeur |
| ------------------------------- | ------ |
| Fichiers analysés               | 85     |
| Tests totaux                    | 407    |
| test.skip                       | 89     |
| test.only                       | 0      |
| waitForTimeout                  | 0      |
| waitForLoadState('networkidle') | 0      |
| setTimeout                      | 6      |

## Tableau détaillé par fichier

| Fichier                           | Tests | Skip | Only | waitForTimeout | networkidle | setTimeout | Tags           | Skip commenté |
| --------------------------------- | ----- | ---- | ---- | -------------- | ----------- | ---------- | -------------- | ------------- |
| 404-page.spec.ts                  | 2     | 0    | 0    | 0              | 0           | 0          | smoke          | ✅            |
| a11y-keyboard.spec.ts             | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| account-deletion.spec.ts          | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| account-export.spec.ts            | 1     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| admin-access.spec.ts              | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| admin-payload-workflow.spec.ts    | 3     | 0    | 0    | 0              | 0           | 0          | critical, auth | ✅            |
| annonce-detail.spec.ts            | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| annonces-feed.spec.ts             | 8     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| auth.spec.ts                      | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| badword-filter.spec.ts            | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| benevolat.spec.ts                 | 7     | 2    | 0    | 0              | 0           | 0          | —              | ✅            |
| calendar-settings.spec.ts         | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| calendrier-a11y.spec.ts           | 9     | 3    | 0    | 0              | 0           | 0          | —              | ✅            |
| calendrier.spec.ts                | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| cgu-reprompt-majeur.spec.ts       | 2     | 0    | 0    | 0              | 0           | 0          | rgpd, critical | ✅            |
| commentaires.spec.ts              | 10    | 12   | 0    | 0              | 0           | 0          | —              | ✅            |
| demarches-detail.spec.ts          | 16    | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| demarches.spec.ts                 | 9     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| domain.spec.ts                    | 5     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| dons-campagnes.spec.ts            | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| dons-redirect.spec.ts             | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| dons.spec.ts                      | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| equipe-detail.spec.ts             | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| equipe.spec.ts                    | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| error-boundary-500.spec.ts        | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| error-pages.spec.ts               | 5     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| export-donnees-rgpd.spec.ts       | 2     | 0    | 0    | 0              | 0           | 0          | rgpd, critical | ✅            |
| feuille-download.spec.ts          | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| groupes-annuaire.spec.ts          | 8     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| health.spec.ts                    | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| home.spec.ts                      | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| homelie-detail.spec.ts            | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| homelies-feed.spec.ts             | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| ics-conformance.spec.ts           | 19    | 7    | 0    | 0              | 0           | 0          | —              | ✅            |
| ics-endpoints.spec.ts             | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| inscription-evenement.spec.ts     | 7     | 18   | 0    | 0              | 0           | 0          | —              | ✅            |
| intention-du-jour.spec.ts         | 1     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| intentions.spec.ts                | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| ios-install-prompt.spec.ts        | 10    | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| legal-a11y.spec.ts                | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| legal-pages.spec.ts               | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| login.spec.ts                     | 14    | 3    | 0    | 0              | 0           | 0          | —              | ✅            |
| maintenance-mode.spec.ts          | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| messagerie-moderation.spec.ts     | 5     | 8    | 0    | 0              | 0           | 0          | —              | ✅            |
| messagerie.spec.ts                | 10    | 11   | 0    | 0              | 0           | 0          | —              | ✅            |
| moderation-dashboard.spec.ts      | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| moderation-ticket.spec.ts         | 3     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| navigation.spec.ts                | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| nde-content.spec.ts               | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| newsletter-double-optin.spec.ts   | 2     | 0    | 0    | 0              | 0           | 0          | rgpd           | ✅            |
| next-mass-countdown.spec.ts       | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| noindex-coverage.spec.ts          | 0     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| notifications-centre.spec.ts      | 3     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| notifications.spec.ts             | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| offline-fallback.spec.ts          | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| onboarding-cgu-flow.spec.ts       | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| onboarding.spec.ts                | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| parametres-hub.spec.ts            | 5     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| parish-selector.spec.ts           | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| paroisses-detail.spec.ts          | 7     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| perf-budgets.spec.ts              | 1     | 0    | 0    | 0              | 0           | 3          | —              | ✅            |
| petites-annonces.spec.ts          | 9     | 4    | 0    | 0              | 0           | 0          | —              | ✅            |
| placeholders-banner.spec.ts       | 1     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| preferences-notifications.spec.ts | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| prier-page.spec.ts                | 1     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| privacy-settings.spec.ts          | 5     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| profil.spec.ts                    | 6     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| push-opt-in.spec.ts               | 1     | 1    | 0    | 0              | 0           | 0          | —              | ✅            |
| pwa-install-ios.spec.ts           | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| pwa-install.spec.ts               | 4     | 1    | 0    | 0              | 0           | 0          | —              | ✅            |
| qr-invitation.spec.ts             | 4     | 4    | 0    | 0              | 0           | 0          | —              | ✅            |
| reactions.spec.ts                 | 8     | 9    | 0    | 0              | 0           | 0          | —              | ✅            |
| recherche-vocale.spec.ts          | 2     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| saints-gallery.spec.ts            | 5     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| sentry-error-capture.spec.ts      | 2     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| seo.spec.ts                       | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| signalement.spec.ts               | 1     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| sitemap.spec.ts                   | 3     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| smoke.spec.ts                     | 16    | 5    | 0    | 0              | 0           | 1          | —              | ✅            |
| suppression-compte-rgpd.spec.ts   | 3     | 0    | 0    | 0              | 0           | 0          | rgpd, critical | ✅            |
| veille-obseques.spec.ts           | 4     | 1    | 0    | 0              | 0           | 0          | critical       | ✅            |
| verification-badge.spec.ts        | 3     | 0    | 0    | 0              | 0           | 0          | critical       | ✅            |
| verification.spec.ts              | 4     | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| vie-paroisse.spec.ts              | 12    | 0    | 0    | 0              | 0           | 0          | —              | ✅            |
| voice-search.spec.ts              | 4     | 0    | 0    | 0              | 0           | 2          | —              | ✅            |

## Action items

- [ ] **0 test.only** — ✅ OK
- [ ] **0 waitForTimeout** — ✅ OK
- [ ] **0 waitForLoadState('networkidle')** — ✅ OK
- [ ] **test.skip justifiés** — ✅ OK
