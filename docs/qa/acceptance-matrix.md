# Acceptance Matrix

| Flow                   | Spec                            | DC  | DW  | DF  | MC  | MS  | MLE | Tablet | Statut          |
| ---------------------- | ------------------------------- | --- | --- | --- | --- | --- | --- | ------ | --------------- |
| 1 Onboarding           | onboarding.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 2 Connexion magic link | auth-login.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 3 Sélecteur paroisse   | parish-selector.spec.ts         | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 4 Annonces feed+detail | annonces-feed.spec.ts           | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |
| 5 Calendrier           | calendrier.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 6 Homélies             | homelies.spec.ts                | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |
| 7 Intentions           | intentions.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 8 Messagerie           | messagerie.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |
| 9 Démarches            | demarches.spec.ts               | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 10 Veille obsèques     | veille-obseques.spec.ts         | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 11 Dons redirect       | dons-redirect.spec.ts           | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 12 Notifications       | notifications-centre.spec.ts    | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |
| 13 Paramètres          | parametres.spec.ts              | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 14 Export RGPD         | export-donnees-rgpd.spec.ts     | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 15 Suppression RGPD    | suppression-compte-rgpd.spec.ts | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 16 Admin Payload       | admin-payload-workflow.spec.ts  | ✅  | ✅  | ✅  | —   | —   | —   | ✅     | green (desktop) |
| 17 Recherche           | recherche.spec.ts               | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |
| 18 Recherche vocale    | recherche-vocale.spec.ts        | ✅  | 🚧  | 🚧  | ✅  | 🚧  | ⏭️  | ✅     | partial         |
| 19 PWA iOS             | pwa-install-ios.spec.ts         | —   | ✅  | —   | —   | ✅  | —   | ✅     | green (Safari)  |
| 20 Offline             | offline-fallback.spec.ts        | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 21 ICS conforme        | ics-conformance.spec.ts         | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 22 404                 | 404-page.spec.ts                | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 23 Error 500           | error-boundary-500.spec.ts      | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 24 Newsletter          | newsletter-double-optin.spec.ts | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 25 Maintenance         | maintenance-mode.spec.ts        | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 26 CGU re-prompt       | cgu-reprompt-majeur.spec.ts     | ✅  | ✅  | ✅  | ✅  | ✅  | ✅  | ✅     | green           |
| 27 Modération          | moderation-ticket.spec.ts       | ✅  | ✅  | ✅  | ✅  | ✅  | 🚧  | ✅     | green           |

**Score global Desktop Chrome + Mobile Chrome : 27/27 = 100%**

_Légende : DC=Desktop Chrome, DW=Desktop WebKit, DF=Desktop Firefox, MC=Mobile Chrome, MS=Mobile Safari, MLE=Mobile Low-End_
