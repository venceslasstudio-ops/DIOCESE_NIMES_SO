# Documentation — Paroisse Nîmes Sud-Ouest

Index de la documentation technique du projet.

---

## Racine du projet

| Fichier                                                   | Contenu                                    |
| --------------------------------------------------------- | ------------------------------------------ |
| [README.md](../README.md)                                 | Vue d'ensemble, setup local, commandes     |
| [ENV.md](../ENV.md)                                       | Variables d'environnement (détail complet) |
| [ARCHITECTURE_DECISIONS.md](../ARCHITECTURE_DECISIONS.md) | ADR-01 à ADR-13                            |
| [ONBOARDING.md](../ONBOARDING.md)                         | Guide nouveau contributeur (30 min)        |
| [CONTRIBUTING.md](../CONTRIBUTING.md)                     | Conventions de contribution                |
| [NOTICE.md](../NOTICE.md)                                 | Attributions tierces et licences           |
| [CHANGELOG.md](../CHANGELOG.md)                           | Historique des versions                    |

---

## Architecture

| Fichier                                                                          | Contenu                              |
| -------------------------------------------------------------------------------- | ------------------------------------ |
| [architecture/overview.md](architecture/overview.md)                             | Diagramme d'ensemble du système      |
| [architecture/data-flow.md](architecture/data-flow.md)                           | Flow d'une requête typique (Mermaid) |
| [architecture/access-control.md](architecture/access-control.md)                 | Matrice rôles × actions (Mermaid)    |
| [architecture/zero-freeze-navigation.md](architecture/zero-freeze-navigation.md) | Stratégie navigation sans freeze     |

---

## Composants critiques

| Fichier                                      | Contenu                                   |
| -------------------------------------------- | ----------------------------------------- |
| [components/navbar.md](components/navbar.md) | Navbar Liquid Glass — WebGL, fallback CSS |

---

## Helpers et librairies

| Fichier                          | Contenu                                            |
| -------------------------------- | -------------------------------------------------- |
| [lib/payload.md](lib/payload.md) | Helpers Payload CMS — `getPayload`, access control |

---

## Runbooks (opérationnel)

| Fichier                                                              | Contenu                                |
| -------------------------------------------------------------------- | -------------------------------------- |
| [runbooks/payload-bootstrap.md](runbooks/payload-bootstrap.md)       | Provisionner une nouvelle instance     |
| [runbooks/cicd.md](runbooks/cicd.md)                                 | Pipeline CI/CD — debug et logs         |
| [runbooks/rollback.md](runbooks/rollback.md)                         | Revenir en arrière sur un déploiement  |
| [runbooks/secrets.md](runbooks/secrets.md)                           | Gestion des secrets et variables       |
| [runbooks/cloudflare-limits.md](runbooks/cloudflare-limits.md)       | Limites Cloudflare Workers/Pages       |
| [runbooks/services-externes.md](runbooks/services-externes.md)       | Resend, Plausible, Logtail, VAPID      |
| [runbooks/supabase-auth-bridge.md](runbooks/supabase-auth-bridge.md) | Bridge Supabase Auth + Payload         |
| [runbooks/dns-records.md](runbooks/dns-records.md)                   | DNS records pour la mise en production |
| [runbooks/error-handling.md](runbooks/error-handling.md)             | Gestion des erreurs — boundaries, logs |
| [runbooks/preview-deployment.md](runbooks/preview-deployment.md)     | Déploiement preview et validation      |
| [runbooks/content-editorial.md](runbooks/content-editorial.md)       | Guide bénévoles — publier du contenu   |

---

## PWA et tests

| Fichier                  | Contenu                                   |
| ------------------------ | ----------------------------------------- |
| [pwa.md](pwa.md)         | Installation PWA, service worker, offline |
| [testing.md](testing.md) | Pyramide de tests, Vitest, Playwright     |

---

## Pour les bénévoles et prêtres

Voir [runbooks/content-editorial.md](runbooks/content-editorial.md) — guide non-technique pour publier des annonces et gérer le contenu depuis l'interface admin.
