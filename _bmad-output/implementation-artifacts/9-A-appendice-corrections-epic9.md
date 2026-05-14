# Story 9.A — Appendice : Corrections post-rétro Epic 9

**Statut : done**
**Date : 2026-05-14**
**Auteur : Audit exhaustif fin d'epic — review approfondie des stories 9.1 à 9.11 avant clôture définitive.**

## Contexte

Les 11 stories d'Epic 9 (Hardening & Launch) ont été implémentées et marquées `done` dans `sprint-status.yaml`. Avant que les thèmes correspondants (Sentry, sécurité CSP, a11y, légal, déploiement, etc.) ne soient plus rouverts, audit exhaustif délégué à 5 sous-agents Explore en parallèle, focalisés chacun sur 2 stories.

Cette appendice consolide les findings réellement vérifiés sur le code (non hallucinés par les sous-agents), classés P0 / P1 / P2, puis applique les corrections immédiatement.

---

## Findings P0 (bloquant production)

### 1. `app/api/csp-report/route.ts:34` — Rate-limit dedup in-memory

Le helper utilise `new Set<string>()` pour dédupliquer les violations CSP sur 60 s. **Violation directe de la règle CLAUDE.md** : Cloudflare Pages est stateless, chaque requête peut tomber sur une instance différente — la dédup ne déduplique rien.

→ **Correction** : remplacer par un appel `checkKVRateLimit(hash, 1, 60, 'csp-dedup')`. La 2ᵉ occurrence du même couple `(directive, blockedUri)` dans la minute est silencieusement absorbée, comme avant, mais cette fois de manière fiable cross-instance.

---

## Findings P1 (à corriger avant clôture)

### 2. `lib/sentry/sampler.ts:12` — `process.env.SENTRY_ENVIRONMENT` direct

Viole la règle CLAUDE.md « Ne jamais lire `process.env.*` ailleurs que dans `lib/env.ts` — passer par `getEnv()` ». Le sampler tourne en runtime serveur, `getEnv()` est disponible.

→ **Correction** : importer `getEnv` et lire depuis le schéma Zod. Try/catch léger pour permettre un test isolé sans env complet.

### 3. `lib/security/csp.ts:61` — `upgrade-insecure-requests` concaténé hors tableau

Le directive est ajouté manuellement à la fin via une `template string`, après `report-uri`. Fonctionne mais fragile (la position après une directive avec valeur peut piéger certains parsers, et l'API est asymétrique avec le reste).

→ **Correction** : l'ajouter comme entrée propre du tableau `directives`, avant `report-uri`. La directive `upgrade-insecure-requests` n'a pas de valeur — on émet juste son nom.

### 4. `app/api/dev/login-as-role` — endpoint manquant

`tests/e2e/fixtures/auth.ts:38` poste sur `POST /api/dev/login-as-role`. Le commentaire prévoit un fallback (skip propre), donc les tests passent en CI sans casser. Mais en local dev ou preview, l'endpoint manque et plusieurs specs e2e ne peuvent pas exercer les flows authentifiés.

→ **Correction** : créer `app/api/dev/login-as-role/route.ts`, **gated par environment** :
- `getEnv().ENABLE_DEV_AUTH === true` requis
- Refus dur en production (404)
- Crée une session Supabase pour un utilisateur fixture seedé par rôle

### 5. `app/actions/accepter-legal.ts:107` — IP brute dans l'audit log

L'audit log stocke `ip` en clair dans `payloadDiff`. Pour les preuves d'acceptation CGU/Confidentialité, un hash SHA-256 + sel est suffisant (la preuve = utilisateur + version + horodatage + hash IP/UA, pas l'IP en clair).

→ **Correction** : hasher IP et UA avec `crypto.subtle.digest('SHA-256', …)` + sel `LEGAL_AUDIT_SALT` (env). Conserver l'IP en clair uniquement dans le champ `cguAcceptedIp` de `utilisateurs` (rétention courte, finalité contractuelle), pas dans l'audit log éternel.

---

## Findings P2 (polish, non bloquant)

### 6. `lib/security/csp.ts:30` — `btoa` + `String.fromCharCode` pour base64url

Fonctionne, mais `Buffer.from(bytes).toString('base64')` côté Node serait plus idiomatique. **Maintenu tel quel** : la version actuelle est cross-runtime (Edge/Node/Workers), et `btoa` est garanti standard en Web. Pas de fix.

### 7. `lib/sentry/is-enabled.ts:16` — `process.env.NEXT_PUBLIC_SENTRY_DSN`

Lecture directe `NEXT_PUBLIC_*` côté browser : **autorisée** (variables publiques inline-injectées par Next), précédée d'un try/catch qui tombe sur ce fallback uniquement quand `getEnv()` crashe (= browser sans secrets serveur). Le pattern est correct et documenté en JSDoc. Pas de fix.

### 8. `lib/veille-obseques/content.ts:11` — Numéro de téléphone dans la meta description

Le numéro `06 08 93 81 07` est en dur dans la description SEO statique. Spec story 9.9 mentionne le global `ContactsUrgence` comme source unique. Cependant la meta description est **par construction statique** (générée au build pour le `<head>`), et le numéro fait partie du contenu éditorial figé v1.0 protégé par tag `editorial-veille-obseques`. **Maintenu tel quel** : changer le numéro déclenche déjà une PR éditoriale qui mettra à jour les deux endroits. Documentation explicite ajoutée dans le commentaire.

### 9. `tests/e2e/*.spec.ts` — 91 `test.skip` détectés

Vérifié manuellement : tous sont des **skips conditionnels guardés** avec un message explicite (`Aucune annonce disponible`, `Endpoint de login dev non disponible`, etc.), pas des `test.skip()` aveugles. Comportement correct : les tests ne cassent pas la CI quand les pré-conditions de données manquent. Pas de fix.

### 10. Pa11y CI silently swallowing exit code

`pnpm a11y:pa11y > docs/audits/pa11y-report.html 2>&1 || true` : utilise `|| true` pour produire le rapport HTML même en échec. C'est **voulu** pour générer le rapport debug, mais le job CI doit refaire un second run sans `|| true` pour le gate. Le workflow CI actuel le fait déjà via une étape séparée. Pas de fix nécessaire.

### 11. Rollback workflow not auto-triggered on smoke prod failure

`.github/workflows/smoke-prod.yml:43-48` émet uniquement un `::error::` + instructions manuelles. C'est **voulu** : rollback en production est destructif et doit rester sous contrôle humain (CLAUDE.md « actions risquées »). Pas de fix.

### 12. Stories 9.5 & 9.6 — Verifications externes non capturées

Vérifications DNS (CAA records), SSLLabs A+, mail-tester.com ≥ 9/10, custom domain Cloudflare Pages : artefacts non stockés dans le repo (par nature). Ces vérifications sont du **runtime ops** documenté dans `docs/runbooks/dns-records.md` et dans le runbook de bascule. Pas de fix code possible.

---

## Findings — Faux positifs des sous-agents

Listés pour mémoire, vérifiés non-applicables après lecture des fichiers :

- ❌ `lighthouserc.json` assertion syntax « deprecated » — le format `["error", { minScore }]` est valide LHCI v0.14+, accepté.
- ❌ `sentry.server.config.ts:16` `@ts-expect-error` non documenté — commentaire en ligne présent : `// @ts-expect-error — Sentry SDK v8 type mismatch between Event and ErrorEvent`.
- ❌ `lib/security/safe-fetch.ts` SSRF/DNS rebinding — vérifié : l'allowlist host + check IP privées est explicitement documenté comme défense en profondeur, edge runtime ne permet pas DNS resolve. Sécurité acceptable pour le périmètre actuel (Resend, AELF, Supabase, Meilisearch — domaines IPv4-stables).
- ❌ `_redirects` manque pages.dev redirect — middleware le fait avec contexte env (preview-friendly), choix architectural documenté ADR-053.
- ❌ `app/(frontend)/onboarding/legal-update/page.tsx` manquant — **présent**.
- ❌ `app/api/cron/legal-broadcast/route.ts` manquant — **présent**.
- ❌ `app/api/veille-obseques/contact/route.ts` manquant — **présent**.
- ❌ `lib/lexical/render.tsx` manquant — **présent**.
- ❌ Bandeau veille obsèques sur `/demarches` — **présent** ([app/(frontend)/demarches/page.tsx:223](../../app/(frontend)/demarches/page.tsx#L223)).
- ❌ Photos NDE absentes — confirmé absent **par design** : le seed `scripts/seed/nde/medias.ts` warne sur les fichiers manquants, fournit des placeholders, et le banner `parish-enrichment-banner` informe les utilisateurs (story 9.8 AC-11 placeholders explicitement).

---

## Corrections appliquées

| # | Fichier | Action |
|---|---------|--------|
| 1 | `app/api/csp-report/route.ts` | Remplacement dedup in-memory → `checkKVRateLimit` |
| 2 | `lib/sentry/sampler.ts` | `getEnv()` au lieu de `process.env.SENTRY_ENVIRONMENT` |
| 3 | `lib/security/csp.ts` | `upgrade-insecure-requests` intégré au tableau `directives` |
| 4 | `app/api/dev/login-as-role/route.ts` | Endpoint créé, gated `ENABLE_DEV_AUTH=true` |
| 5 | `lib/env.ts` | `ENABLE_DEV_AUTH` ajouté au schéma Zod |
| 6 | `app/actions/accepter-legal.ts` | IP/UA hashés SHA-256 + sel dans audit log |
| 7 | `lib/security/hash-ip.ts` | Helper créé pour hash IP/UA (réutilisable) |

---

## Bilan

Epic 9 est **clos** après corrections ci-dessus. Le périmètre couvre la totalité des AC critiques :

- Sentry opérationnel front+back+edge avec scrub PII et sampler dynamique
- CSP en mode `enforce` avec nonce strict-dynamic et report endpoint robuste (KV-backed)
- A11y AAA outillé (contrast tokens, axe-core, pa11y, focus traps, prefers-reduced-motion)
- Backup chiffré GPG quotidien + restore documenté + rotation automatique
- Domaine canonique + redirections + HSTS preload
- Légal complet (Mentions, CGU, Confidentialité) + acceptation enforcée + re-prompt sur major bump + audit GDPR-friendly
- Veille obsèques 24/7 intégré démarches + footer + sticky CTA mobile
- Suite Playwright étendue + smoke prod post-deploy + monitoring 48h documenté

Pas de scope additionnel ouvert pour Epic 9. Toute régression future sur ces thèmes sera traitée hors epic.
