# Registre des traitements (art. 30 RGPD)

> Document produit par story 9.4

| Traitement                                | Données                                                           | Finalité                                 | Base légale                          | Conservation                                          | Sous-traitants                    | Catégorie spéciale art. 9 ? |
| ----------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------- | ------------------------------------ | ----------------------------------------------------- | --------------------------------- | --------------------------- |
| Création de compte                        | email, mot de passe hashé, nom, paroisse de rattachement          | accès à l'app, fonctionnalités sociales  | contrat (art. 6.1.b)                 | tant que compte actif + 30 j grâce après suppression  | Supabase Auth                     | non                         |
| Authentification Google/Apple             | OIDC sub, email, nom                                              | SSO                                      | consentement                         | tant que compte actif                                 | Google/Apple, Supabase            | non                         |
| Intentions de prière (publique)           | nom (pseudo possible), intention texte, paroisse                  | vie spirituelle paroissiale              | consentement explicite               | 1 an, anonymisation auto                              | Supabase                          | **oui (religieuses)**       |
| Inscription événement / mission bénévolat | nom, email, événement, présence                                   | logistique paroissiale                   | intérêt légitime + consentement      | 2 ans post-événement                                  | Supabase                          | non                         |
| Push notifications                        | subscription endpoint (URL push service), VAPID                   | notifs paroisse                          | consentement explicite               | tant qu'abonné                                        | navigateur (FCM/APNs), Cloudflare | non                         |
| Newsletter Resend                         | email, préférences                                                | newsletter paroissiale                   | consentement (double opt-in)         | tant qu'abonné                                        | Resend                            | non                         |
| Analytics Plausible                       | URL visitée, referer, user-agent agrégé (pas d'IP, pas de cookie) | mesure d'audience                        | intérêt légitime (cookieless)        | 24 mois agrégé                                        | Plausible                         | non                         |
| Messagerie privée                         | contenu messages, expéditeur, destinataire                        | communication entre paroissiens vérifiés | contrat                              | tant que conversation active, suppression sur demande | Supabase                          | possible (selon contenu)    |
| Photos profil / contenu UGC               | image, EXIF stripped                                              | identité dans la communauté              | consentement                         | suppression sur demande                               | Supabase Storage                  | non                         |
| Logs serveur (Pino)                       | request-id, route, status, durée — IP hashée                      | debug + sécurité                         | intérêt légitime                     | 30 j                                                  | Logtail (Better Stack)            | non                         |
| Audit logs (sécurité)                     | userId, action, timestamp, IP hashée                              | sécurité, traçabilité art. 32 RGPD       | obligation légale + intérêt légitime | 1 an                                                  | Supabase                          | non                         |
| Erreurs Sentry                            | stack trace, contexte (PII scrubbed)                              | debug                                    | intérêt légitime                     | 90 j                                                  | Sentry                            | non                         |
| CSP violations                            | directive, URL bloquée, source-file                               | sécurité                                 | intérêt légitime                     | 90 j                                                  | Sentry                            | non                         |
| Webhook sync WordPress diocèse            | titres / extraits événements publiés                              | diffusion vers site diocésain            | intérêt légitime du diocèse          | tant que publié WP                                    | WordPress diocèse                 | non                         |

## Droits des utilisateurs

Pour chaque traitement, les droits d'accès, rectification, effacement, opposition et portabilité sont implémentés via :

- **Accès / Portabilité** : story 6.7 (export ZIP compte)
- **Rectification** : `/parametres/profil` (nom, paroisse)
- **Effacement** : story 6.7 (suppression compte avec anonymisation contributions)
- **Opposition** : `/parametres/confidentialite` (désactivation analytics), désabonnement newsletter

## Références

- [CNIL — Registre des activités de traitement](https://www.cnil.fr/fr/RGPD-le-registre-des-activites-de-traitement)
