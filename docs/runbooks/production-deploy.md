# Runbook — Bascule Production v1.0.0

> Story 9.11 — Bascule production v1.0.0 : pre-flight, deploy, smoke, monitoring 48 h.
> Ce runbook couvre J-7 → J-Day → J+2.

---

## Table des matieres

1. [Pre-flight checklist (J-1)](#pre-flight-checklist-j-1)
2. [Code freeze (J-2 → J+2)](#code-freeze-j-2--j2)
3. [Communication stakeholders](#communication-stakeholders)
4. [Bascule J-Day (T-30 → T+40)](#bascule-j-day-t-30--t40)
5. [Smoke automatique](#smoke-automatique)
6. [Smoke manuel 10 points](#smoke-manuel-10-points)
7. [Commandes cle](#commandes-cle)
8. [ADR-064 — Strategie deploy](#adr-064--strategie-deploy)

---

## Pre-flight checklist (J-1)

> **Regle** : Aucun item rouge ne peut subsister a J-0 09h sans decision ecrite de report.

### 1. Stories & Sprint

| #   | Item                                                      | Statut |
| --- | --------------------------------------------------------- | ------ |
| 1   | Epic 1–8 + 9.1–9.10 status `done` dans sprint-status.yaml | [ ]    |
| 2   | sprint-status.yaml a jour (dernier update J-1)            | [ ]    |
| 3   | CHANGELOG.md mis a jour avec v1.0.0                       | [ ]    |
| 4   | `pnpm audit --prod` = 0 vuln critique/haute               | [ ]    |

### 2. Base de donnees

| #   | Item                                          | Statut |
| --- | --------------------------------------------- | ------ |
| 5   | Supabase prod plan verifie (Pro ou superieur) | [ ]    |
| 6   | PITR 7 j active                               | [ ]    |
| 7   | RLS audite sur toutes tables sensibles        | [ ]    |
| 8   | Version PostgreSQL 17                         | [ ]    |
| 9   | `pnpm payload:migrate:status` → 0 pending     | [ ]    |
| 10  | Dump schema archive dans backup               | [ ]    |

### 3. Secrets

| #   | Item                                           | Statut |
| --- | ---------------------------------------------- | ------ |
| 11  | Cloudflare Pages secrets audites (32 attendus) | [ ]    |
| 12  | GitHub Actions secrets audites (28 attendus)   | [ ]    |
| 13  | `git secrets --scan` propre                    | [ ]    |
| 14  | VAPID prod keys distinctes de preview          | [ ]    |

### 4. DNS / TLS

| #   | Item                                           | Statut |
| --- | ---------------------------------------------- | ------ |
| 15  | `nimes-sud.catholique.fr` actif et resout      | [ ]    |
| 16  | SSL A+ Qualys SSL Labs                         | [ ]    |
| 17  | CSP enforce actif 24 h sans violation critique | [ ]    |
| 18  | Redirects WordPress mappes et testes           | [ ]    |

### 5. Observabilite

| #   | Item                                           | Statut |
| --- | ---------------------------------------------- | ------ |
| 19  | Sentry release `v1.0.0` creee                  | [ ]    |
| 20  | Source maps uploades sur Sentry                | [ ]    |
| 21  | Plausible site `nimes-sud.catholique.fr` actif | [ ]    |
| 22  | Pino sink OK (logs Cloudflare visibles)        | [ ]    |
| 23  | AuditLog table accessible                      | [ ]    |

### 6. Services externes

| #   | Item                                      | Statut |
| --- | ----------------------------------------- | ------ |
| 24  | Resend domain verified SPF + DKIM + DMARC | [ ]    |
| 25  | Test envoi Resend prod (1 magic link)     | [ ]    |
| 26  | VAPID prod teste sur device admin         | [ ]    |
| 27  | Meilisearch Fly up et index initialise    | [ ]    |
| 28  | KV prod crees (RATE_LIMIT_KV, etc.)       | [ ]    |

### 7. Communication

| #   | Item                                      | Statut |
| --- | ----------------------------------------- | ------ |
| 29  | Mail J-7 envoye (cure + EAP + referents)  | [ ]    |
| 30  | Mail J-1 rappel envoye                    | [ ]    |
| 31  | Copie newsletter paroisse NDE prete       | [ ]    |
| 32  | Copie post diocese prete                  | [ ]    |
| 33  | Annonce homelie dimanche suivant prete    | [ ]    |
| 34  | Contact astreinte communique (tel + mail) | [ ]    |

### 8. Workflows & Tests

| #   | Item                                | Statut |
| --- | ----------------------------------- | ------ |
| 35  | `production.yml` teste en preview   | [ ]    |
| 36  | `smoke-prod.yml` vert en preview    | [ ]    |
| 37  | `rollback.yml` teste en preview J-2 | [ ]    |
| 38  | 5 specs `@smoke` vertes localement  | [ ]    |
| 39  | Test rollback preview <= 15 min     | [ ]    |
| 40  | Lighthouse CI budget vert           | [ ]    |
| 41  | Suite e2e full verte                | [ ]    |

### 9. Crons & Backup

| #   | Item                                | Statut |
| --- | ----------------------------------- | ------ |
| 42  | Crons Cloudflare triggers confirmes | [ ]    |
| 43  | Backup quotidien J-1 reussi         | [ ]    |
| 44  | Snapshot Meilisearch J-1 reussi     | [ ]    |
| 45  | Script full-snapshot fonctionne     | [ ]    |

### 10. Document de signature

| #   | Item                                        | Statut |
| --- | ------------------------------------------- | ------ |
| 46  | Checklist signee par dev principal          | [ ]    |
| 47  | Checklist revue et signee par PO (cure NDE) | [ ]    |

---

## Code freeze (J-2 → J+2)

- Branche `main` protegee : require PR review + status checks.
- Seuls hotfix securite (label `hotfix-prod`) peuvent merger pendant le freeze.
- Hook pre-push local affiche : **CODE FREEZE J-2 → J+2**.

---

## Communication stakeholders

### Email J-7

**Destinataires** : cure NDE + EAP + referents 4 autres paroisses.

**Contenu** :

- Date + heure bascule (mardi 09h CET).
- Fenetre maintenance prevue (max 30 min, idealement 0).
- URL preview + URL prod future.
- Contact astreinte dev (telephone + email).

### Email J-1

**Contenu** :

- Rappel date/heure bascule.
- Checklist courte : paroissiens prevenus ? newsletter prete ?

---

## Bascule J-Day (T-30 → T+40)

> **Fenetre** : mardi 09h CET (creneau bas trafic, hors WE, hors dimanche, hors fetes religieuses majeures).

| Etape | Horaire | Action                                                                          | AuditLog                      |
| ----- | ------- | ------------------------------------------------------------------------------- | ----------------------------- |
| T-30  | 08h30   | Backup complet pre-deploy (pg_dump, Storage rclone, Meilisearch snapshot)       | `deploy.production-started`   |
| T-15  | 08h45   | Tag git `v1.0.0` annote + push + GitHub release draft                           | —                             |
| T-10  | 08h50   | Trigger workflow `production.yml` (workflow_dispatch `confirm=YES_DEPLOY_PROD`) | —                             |
| T-5   | 08h55   | Build Cloudflare Pages termine (<= 8 min)                                       | —                             |
| T+0   | 09h00   | Deploiement actif, propagation Cloudflare <= 60 s                               | —                             |
| T+2   | 09h02   | Smoke prod automatique (`smoke-prod.yml`) declenche                             | —                             |
| T+10  | 09h10   | Smoke prod manuel — checklist QA 10 points                                      | —                             |
| T+15  | 09h15   | Maintenance mode OFF (`MAINTENANCE_MODE=false`)                                 | —                             |
| T+20  | 09h20   | `wrangler tail` confirme crons triggers                                         | —                             |
| T+25  | 09h25   | Sentry confirme reception events release `v1.0.0`                               | —                             |
| T+30  | 09h30   | Plausible confirme pageviews vivants                                            | —                             |
| T+35  | 09h35   | AuditLog `deploy.production-completed`                                          | `deploy.production-completed` |
| T+40  | 09h40   | Email stakeholders « C'est en ligne »                                           | —                             |

> Chaque etape horodatee est archivee dans `docs/launch-report.md` (cree J+2).

---

## Smoke automatique

Declenche par `smoke-prod.yml` post-deploy ou manuellement via `workflow_dispatch`.

```bash
gh workflow run smoke-prod.yml
```

Specs taggees `@smoke` (5 specs) :

| Spec                               | Couverture                               |
| ---------------------------------- | ---------------------------------------- |
| `tests/e2e/smoke/home.spec.ts`     | Accueil charge < 3 s, navbar visible     |
| `tests/e2e/smoke/auth.spec.ts`     | Page login affiche formulaire magic link |
| `tests/e2e/smoke/feed.spec.ts`     | Feed annonces NDE repond 200             |
| `tests/e2e/smoke/calendar.spec.ts` | `/communaute/calendrier` charge          |
| `tests/e2e/smoke/search.spec.ts`   | `/recherche?q=test` repond < 500 ms      |

**Echec** → workflow rouge → notification email dev principal → trigger rollback manuel.

---

## Smoke manuel 10 points

> Execute sur device mobile reel (iPhone iOS dernier + Android entree de gamme) par binome dev + cure.

| #   | Test                                   | Criteres                                                         |
| --- | -------------------------------------- | ---------------------------------------------------------------- |
| 1   | Ouvrir https://nimes-sud.catholique.fr | Page accueil paroisse NDE par defaut                             |
| 2   | Login email magic link                 | Email recu <= 30 s, lien ouvre session active                    |
| 3   | Deposer intention de priere test       | Confirmation immediate + visible feed (puis supprimee par admin) |
| 4   | Ouvrir feed annonces NDE               | >= 3 annonces seedees affichees                                  |
| 5   | Ouvrir une homelie                     | Contenu Lexical rendu, audio joue si present                     |
| 6   | Ouvrir calendrier                      | Evenements seedes affiches, filtre paroisse fonctionne           |
| 7   | Telecharger feuille paroissiale PDF    | Fichier ouvre, 1 page, branding correct                          |
| 8   | Accepter notifications push            | Prompt accepte, push test recue depuis admin Payload             |
| 9   | Voir veille obseques                   | Liste vide ou seed test                                          |
| 10  | Tester recherche `/recherche?q=messe`  | Meilisearch retourne >= 1 hit en < 200 ms p95                    |

---

## Commandes cle

```bash
# Pre-flight check migrations
pnpm payload:migrate:status

# Pre-flight check build
pnpm build:cf

# Backup pre-deploy (story 9.5)
pnpm tsx scripts/backup/full-snapshot.ts --tag pre-v1.0.0

# Tag git v1.0.0
git tag -a v1.0.0 -m "Release v1.0.0 — Paroisse Nimes Sud-Ouest"
git push origin v1.0.0

# GitHub release draft
gh release create v1.0.0 --draft --title "v1.0.0 — Lancement plateforme paroisse" --notes-file CHANGELOG.md

# Trigger workflow production
gh workflow run production.yml -f confirm=YES_DEPLOY_PROD -f release_tag=v1.0.0

# Surveiller deploy Cloudflare
wrangler pages deployment tail --project-name=paroisse-nimes-sud-ouest

# Surveiller crons
wrangler tail --format pretty

# Smoke automatique manuel
gh workflow run smoke-prod.yml

# Smoke local sur prod URL
PLAYWRIGHT_BASE_URL=https://nimes-sud.catholique.fr pnpm test:e2e:smoke

# Check Meilisearch Fly
fly status -a paroisse-nimes-sud-search
fly logs -a paroisse-nimes-sud-search

# Check Sentry release
curl -s "https://sentry.io/api/0/organizations/<org>/releases/v1.0.0/" \
  -H "Authorization: Bearer $SENTRY_AUTH_TOKEN"

# Rollback
gh workflow run rollback.yml -f release_tag=v0.9.0 -f confirm=YES_ROLLBACK_PROD

# Post-deploy AuditLog query
psql "$DATABASE_URL_MIGRATE" -c "SELECT event, created_at, metadata FROM audit_logs WHERE event LIKE 'deploy.%' ORDER BY created_at DESC LIMIT 10;"

# Lighthouse CI J+1
pnpm lhci:run --collect.url=https://nimes-sud.catholique.fr
```

---

## ADR-064 — Strategie deploy

**Contexte** : Trafic estime < 1000 PV/jour les 30 premiers jours.

**Decision** : Deploy direct (pas de canary/blue-green).

**Justification** :

- Stack stateless Cloudflare Pages → rollback < 5 min via re-deploy tag precedent.
- Cout engineering canary (feature flags + traffic split) > benefice pour MVP 5 paroisses.
- Mitigations : pre-flight strict + smoke prod + observation 48 h.

**Consequences** :

- Pas de traffic splitting.
- Rollback rapide via tag git precedent.
- Monitoring 48 h obligatoire post-deploy.

---

## Ressources

- [rollback.md](production-rollback.md) — plan de rollback detaille
- [post-launch-monitoring.md](post-launch-monitoring.md) — surveillance 48 h
- [post-mortem-template.md](post-mortem-template.md) — template incident
- [backup-restore.md](backup-restore.md) — strategie backup
- [cicd.md](cicd.md) — architecture pipeline CI/CD
- [secrets.md](secrets.md) — inventaire secrets
