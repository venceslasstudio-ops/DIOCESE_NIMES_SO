# Story 9.6 : Configuration du domaine `nimes-sud.catholique.fr` (Cloudflare Pages + DNS + SSL/TLS strict + redirections canoniques + sous-domaines techniques) — coordination diocèse

Status: backlog

## Story

En tant que **lead technique responsable de la mise en production de la plateforme paroissiale Nîmes Sud-Ouest sur son domaine officiel `nimes-sud.catholique.fr` (sous-domaine du diocèse de Nîmes, zone `catholique.fr` administrée par Hybride Conseil)**,
je veux **configurer en bonne et due forme le domaine principal côté Cloudflare Pages, créer l'ensemble des records DNS (CNAME, SPF, DKIM Resend, DMARC, CAA), activer SSL/TLS strict avec HSTS preload, mettre en place les redirections canoniques (`*.pages.dev` → domaine prod, HTTP → HTTPS, vieilles URLs WordPress diocèse si applicables), aligner la PWA + sitemap + manifest + service worker sur le nouveau host, et coordonner la bascule avec l'administrateur DNS du diocèse**,
afin de **livrer en production une URL stable, certifiée, indexable, deliverability email A+, sans casser la PWA installée chez les premiers testeurs, sans fuite de cookies entre sous-domaines de `catholique.fr`, et avec un plan de rollback DNS clair en cas d'incident**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.1 (bootstrap infra Cloudflare Pages + project `paroisse-nimes-sud`).
  - Story 1.13 (CI/CD env vars Cloudflare Pages production).
  - Story 7.x (SEO : `app/sitemap.ts`, `app/robots.ts`, OG image, Schema.org Organization).
  - Story 9.4 (en-têtes de sécurité : CSP, HSTS, `X-Frame-Options`, `Permissions-Policy`).
  - Story 9.5 (PWA installable, manifest, service worker scope `/`).
- **Couplages** :
  - Story 8.7 (Meilisearch self-hosted) : sous-domaine optionnel `search.nimes-sud.catholique.fr` (CNAME Fly.io). Non bloquant.
  - Story 9.7 (Resend transactionnel) : SPF/DKIM/DMARC doivent être actifs avant tout envoi prod.
  - Story 9.8 (monitoring / Sentry / UptimeRobot) : checks ciblent l'URL canonique.
- **Coordination externe** :
  - **Hybride Conseil** (gestion zone DNS `catholique.fr` côté diocèse de Nîmes).
  - **Administrateur diocèse** (validation finale de la création du sous-domaine, validation du contenu MX/SPF pour ne pas casser `nimes-catholique.fr`).
- **Source de vérité** :
  - Project Cloudflare Pages : `paroisse-nimes-sud`.
  - Custom domain : `nimes-sud.catholique.fr`.
  - Branch prod = `main` → `nimes-sud.catholique.fr`. Previews = `*.paroisse-nimes-sud.pages.dev` (non indexées, non canoniques).
- **Hors-périmètre** :
  - Migration de contenu WordPress diocèse (au cas par cas, story dédiée si volumétrie).
  - Apex `catholique.fr` (géré par diocèse, hors scope).
  - Sous-domaine `cdn.nimes-sud.catholique.fr` (déféré sauf besoin Supabase Storage signé).
  - Configuration boîte mail réelle (Resend = transactionnel uniquement, pas de réception).

## Acceptance Criteria

1. **AC-1 — Création du sous-domaine côté diocèse** :
   - Demande formelle envoyée à Hybride Conseil (ticket joint au PR) avec la liste des records à créer.
   - Validation reçue par écrit avant tout changement.
   - Sous-domaine `nimes-sud.catholique.fr` créé dans la zone `catholique.fr`.
   - Aucun impact sur `nimes-catholique.fr` (vérifié post-bascule : `dig nimes-catholique.fr` inchangé).

2. **AC-2 — Records DNS appliqués** :
   - Table complète des records appliquée (cf. *Dev Notes — DNS records*).
   - CNAME `nimes-sud` → `paroisse-nimes-sud.pages.dev` (TTL Auto si Cloudflare, sinon 3600 s).
   - SPF, DKIM Resend, DMARC, CAA, Return-Path Resend tous présents.
   - `dig` sur 5 résolveurs publics (Google `8.8.8.8`, Cloudflare `1.1.1.1`, OpenDNS, Quad9, AdGuard) → résultats cohérents. Capture jointe.
   - DNSSEC : statut documenté (activé côté zone diocèse ? sinon non-bloquant).

3. **AC-3 — Cloudflare Pages custom domain** :
   - Custom domain ajouté au project Pages : `nimes-sud.catholique.fr`.
   - Status Pages : *Active* (validation CNAME passée).
   - Branch prod `main` → mappée au custom domain.
   - Branches preview (`feat/*`, PR previews) → restent sur `*.paroisse-nimes-sud.pages.dev`, **non indexées** (cf. AC-9).
   - Variable d'env Cloudflare Pages **production** : `NEXT_PUBLIC_SITE_URL=https://nimes-sud.catholique.fr`.
   - Variable d'env **preview** : `NEXT_PUBLIC_SITE_URL=https://<branch>.paroisse-nimes-sud.pages.dev` (dynamique via build hook ou laissé vide → fallback host header).

4. **AC-4 — SSL/TLS strict** :
   - Cloudflare SSL mode : **Full (strict)** activé.
   - Universal SSL : actif (Google Trust Services WE1, ECDSA P-256 + RSA 2048 fallback).
   - **TLS minimum** = 1.2, TLS 1.3 préféré.
   - Cipher suites modernes uniquement (vérifier exclusion RC4/3DES/CBC legacy).
   - **HSTS** activé : `max-age=31536000; includeSubDomains; preload` (cf. story 9.4).
   - Soumission au **HSTS Preload List** (`hstspreload.org`) : screen joint au PR, statut « Pending Submission » accepté pour cette story (admission peut prendre semaines).
   - **SSLLabs scan** : grade **A+** (rapport HTML joint).
   - **Always Use HTTPS** activé côté Cloudflare (redirect 308 HTTP → HTTPS au niveau edge).

5. **AC-5 — Redirections canoniques** :
   - Toutes les variantes non-canoniques redirigent en **301** vers `https://nimes-sud.catholique.fr` (sauf preview branches qui restent sur leur URL `.pages.dev`).
   - Fichier `public/_redirects` Cloudflare Pages (ou middleware Next.js si nécessité de logique) couvre :
     - `paroisse-nimes-sud.pages.dev/*` → `https://nimes-sud.catholique.fr/:splat` (301).
     - `www.nimes-sud.catholique.fr/*` (au cas où créé par erreur) → `https://nimes-sud.catholique.fr/:splat` (301).
     - HTTP → HTTPS automatique Cloudflare (308).
   - Tableau de mapping vieux WordPress diocèse → nouveau (cf. *Dev Notes — Redirections matrix*) — si tickets fournis par diocèse, sinon section laissée vide avec note explicite.
   - **Trailing slash policy** : Next.js défaut = pas de trailing slash. Documenté + test `tests/e2e/domain.spec.ts`.
   - **Preview detection** : middleware ou `_redirects` ne s'applique **pas** sur `*.pages.dev` quand env = preview, pour ne pas casser previews.

6. **AC-6 — Manifest PWA** :
   - `public/manifest.json` : `"start_url": "https://nimes-sud.catholique.fr/"`, `"scope": "/"`, `"id": "https://nimes-sud.catholique.fr/"`.
   - `theme_color`, `background_color`, `icons` (192, 512, maskable) non régressés.
   - Test d'installation PWA sur 3 devices (Android Chrome, iOS Safari 17+, desktop Chrome) → captures jointes.
   - Aucun warning Lighthouse PWA après bascule.

7. **AC-7 — Service worker** :
   - `public/sw.js` ne contient **aucune URL hardcodée** vers `pages.dev`.
   - Scope = `/` confirmé.
   - Test : utilisateur ayant installé la PWA sur `paroisse-nimes-sud.pages.dev` est correctement redirigé vers `nimes-sud.catholique.fr` et le SW se ré-enregistre sans casser le cache offline. Documenté + capture du flow.
   - Bump version SW (`SW_VERSION`) pour forcer cache refresh post-bascule.

8. **AC-8 — Sitemap, robots, SEO** :
   - `app/sitemap.ts` : URLs basées sur `getEnv().NEXT_PUBLIC_SITE_URL` (jamais hardcodé).
   - `app/robots.ts` :
     - Si `NODE_ENV=production` ET host = `nimes-sud.catholique.fr` → `Allow: /` + lien sitemap.
     - Sinon (`*.pages.dev`) → `Disallow: /` + `X-Robots-Tag: noindex` en header.
   - Vérification Google Search Console via meta tag ou TXT record (Sec 2 du runbook).
   - Schema.org `Organization` avec `url: https://nimes-sud.catholique.fr` + `sameAs` vers Facebook/Instagram paroisse (si fournis).
   - OG image canonique : `https://nimes-sud.catholique.fr/og-image.png` (1200×630, ≤ 200 KB).
   - Canonical tags `<link rel="canonical">` sur toutes les pages : pointent vers domaine canonique.

9. **AC-9 — Previews non indexables** :
   - Toutes les URLs `*.paroisse-nimes-sud.pages.dev` retournent :
     - Header `X-Robots-Tag: noindex, nofollow` (via middleware Next.js conditionnel sur `host`).
     - `robots.txt` = `Disallow: /`.
   - Vérifié par `tests/e2e/domain.spec.ts` (cas preview).

10. **AC-10 — CORS & cookies** :
    - Audit de tous les endpoints `app/api/*` :
      - Endpoints publics (RSS, ICS calendrier, sitemap) → `Access-Control-Allow-Origin: *`.
      - Endpoints privés (push subscribe, messagerie, notifications, admin) → `Access-Control-Allow-Origin: https://nimes-sud.catholique.fr` strict.
    - Cookies de session Supabase + Payload :
      - `Domain` attribute **non spécifié** (par défaut = host) pour éviter fuite vers autres sous-domaines `catholique.fr`.
      - Préfixe `__Host-` recommandé sur cookies CSRF (Secure + Path=/ + pas de Domain).
      - Vérifié via DevTools captures post-bascule.

11. **AC-11 — Email Resend (sender domain)** :
    - Domaine sender `mail.nimes-sud.catholique.fr` vérifié dans dashboard Resend (status *Verified*).
    - SPF, DKIM, DMARC actifs (cf. table records). Vérifiés via `mail-tester.com`.
    - From canonique : `Paroisse Nîmes Sud-Ouest <ne-pas-repondre@mail.nimes-sud.catholique.fr>`.
    - Reply-To : `contact@nimes-sud.catholique.fr` (boîte gérée paroisse, hors scope création).
    - **Score mail-tester.com ≥ 9/10** (rapport joint).
    - Boucle de feedback Return-Path Resend (MX `bounces.mail.nimes-sud.catholique.fr`) configurée.

12. **AC-12 — Monitoring uptime** :
    - 3 health checks externes (UptimeRobot gratuit OU Cloudflare Health Checks) :
      - `GET https://nimes-sud.catholique.fr/` toutes les 5 min (timeout 10 s, attente 200).
      - `GET https://nimes-sud.catholique.fr/api/health` toutes les 5 min (200 + JSON `{ok:true}`).
      - `GET https://nimes-sud.catholique.fr/api/calendar/nimes-sud.ics` toutes les 15 min (200 + Content-Type `text/calendar`).
    - Alerte email + webhook Sentry si 2 échecs consécutifs.
    - SSL expiry monitoring : Cloudflare gère, alerte interne 30 j avant si jamais custom cert.
    - DNS health : check externe `dig CNAME nimes-sud.catholique.fr` chaque heure (script ops `scripts/ops/dns-health.ts`, log Pino).

13. **AC-13 — Tests** :
    - `tests/e2e/domain.spec.ts` (Playwright) :
      - Vérifie présence header `Strict-Transport-Security` avec `max-age >= 31536000` et `preload`.
      - Vérifie redirect 301 `paroisse-nimes-sud.pages.dev` → `nimes-sud.catholique.fr` (status + Location header).
      - Vérifie SSL cert valide (chaîne complète, non expiré, hostname match).
      - Vérifie sitemap accessible et URLs en `https://nimes-sud.catholique.fr`.
      - Vérifie `robots.txt` prod = `Allow: /` et preview = `Disallow: /`.
      - Vérifie canonical tag sur `/`, `/communaute`, `/prier`.
    - `tests/e2e/pwa-install.spec.ts` (extend story 9.5) : install + redirect SW.
    - `tests/integration/cors-strict.test.ts` : 5 endpoints privés rejettent origin externe.
    - Script `scripts/audit/broken-links.ts` : crawl du site post-bascule → 0 lien interne cassé (rapport JSON joint).

14. **AC-14 — Documentation** :
    - `docs/runbooks/dns-records.md` : mis à jour avec la table finale (state actuel cf. fichier existant).
    - `docs/runbooks/domain-setup.md` : nouvelle procédure pas-à-pas (création initiale, ordre des opérations, ticket Hybride).
    - `docs/runbooks/domain-rollback.md` : procédure rollback (revert CNAME → page.dev, désactivation custom domain Pages, communication utilisateurs, TTL DNS court 300 s pré-bascule).
    - **ADR-056** : « Choix d'un sous-domaine `nimes-sud.catholique.fr` plutôt qu'un TLD dédié `paroissenimessud.fr` ». Justifier coût zéro, autorité diocèse, cohérence marque.
    - **ADR-057** : « Stratégie de redirections vieux WordPress diocèse — table de mapping vs catch-all ». Documenté même si la table est vide à T0.

## Tasks / Subtasks

- [ ] **Task 1 — Coordination diocèse** (AC #1)
  - [ ] 1.1 Rédiger ticket Hybride Conseil avec table records.
  - [ ] 1.2 Obtenir validation écrite admin diocèse.
  - [ ] 1.3 Confirmer fenêtre de bascule (heure faible trafic, idéalement mardi 10h–12h).
  - [ ] 1.4 Pré-baisser TTL des records pré-existants à 300 s (J-2) si modification d'un record vivant — non applicable ici (création seule).
- [ ] **Task 2 — Application des records DNS** (AC #2)
  - [ ] 2.1 Création CNAME `nimes-sud` → `paroisse-nimes-sud.pages.dev`.
  - [ ] 2.2 Création SPF, DKIM Resend, DMARC sur `nimes-sud` et `mail.nimes-sud`.
  - [ ] 2.3 Création CAA `letsencrypt.org` + `pki.goog` + `google.com` (Cloudflare Universal SSL utilise Google Trust Services WE1 en 2025).
  - [ ] 2.4 Création MX bounces Resend.
  - [ ] 2.5 Vérification propagation 5 résolveurs, capture.
- [ ] **Task 3 — Custom domain Cloudflare Pages** (AC #3, #4)
  - [ ] 3.1 Ajouter custom domain Pages → attendre status *Active*.
  - [ ] 3.2 SSL mode Full (strict) + TLS min 1.2 + Always Use HTTPS.
  - [ ] 3.3 HSTS preload + soumission `hstspreload.org`.
  - [ ] 3.4 Update env vars production : `NEXT_PUBLIC_SITE_URL`.
  - [ ] 3.5 Redéploiement branche `main`.
- [ ] **Task 4 — Redirections canoniques** (AC #5, #9)
  - [ ] 4.1 Fichier `public/_redirects` ou middleware (selon contrainte logique host).
  - [ ] 4.2 Implémenter middleware `middleware.ts` (Edge runtime) avec :
    - Si `host === 'paroisse-nimes-sud.pages.dev'` ET env = production → 301 vers `https://nimes-sud.catholique.fr` + `:pathname`.
    - Si `host.endsWith('.paroisse-nimes-sud.pages.dev')` → ajouter `X-Robots-Tag: noindex, nofollow`.
  - [ ] 4.3 Mapping vieux WP diocèse (table vide ou peuplée selon retour admin).
- [ ] **Task 5 — Manifest, SW, SEO** (AC #6, #7, #8)
  - [ ] 5.1 Update `public/manifest.json` (start_url, scope, id).
  - [ ] 5.2 Bump `SW_VERSION` dans `public/sw.js` + test re-register.
  - [ ] 5.3 Vérifier `app/sitemap.ts` et `app/robots.ts` (refacto si hardcoded).
  - [ ] 5.4 Schema.org Organization + OG image.
  - [ ] 5.5 Google Search Console verification (TXT ou meta).
- [ ] **Task 6 — CORS & cookies audit** (AC #10)
  - [ ] 6.1 Audit `app/api/**/route.ts` : lister origins, durcir.
  - [ ] 6.2 Helper `lib/cors/origin.ts` (allowlist + check).
  - [ ] 6.3 Renommer cookies CSRF en `__Host-csrf` si besoin.
- [ ] **Task 7 — Email Resend** (AC #11)
  - [ ] 7.1 Vérifier domaine sender Resend (DKIM/SPF/DMARC).
  - [ ] 7.2 Test `mail-tester.com` (≥ 9/10).
  - [ ] 7.3 Update `lib/email/send.ts` From/Reply-To.
- [ ] **Task 8 — Monitoring** (AC #12)
  - [ ] 8.1 UptimeRobot 3 checks + webhook Sentry.
  - [ ] 8.2 Script `scripts/ops/dns-health.ts` + cron horaire Cloudflare.
  - [ ] 8.3 Alerte SSL expiry (Cloudflare Notifications).
- [ ] **Task 9 — Tests** (AC #13)
  - [ ] 9.1 `tests/e2e/domain.spec.ts`.
  - [ ] 9.2 `tests/integration/cors-strict.test.ts`.
  - [ ] 9.3 `scripts/audit/broken-links.ts` exécuté + rapport joint.
- [ ] **Task 10 — Documentation** (AC #14)
  - [ ] 10.1 Update `docs/runbooks/dns-records.md`.
  - [ ] 10.2 `docs/runbooks/domain-setup.md`.
  - [ ] 10.3 `docs/runbooks/domain-rollback.md`.
  - [ ] 10.4 ADR-056 + ADR-057.

## Dev Notes

### DNS records — table finale

> Tous les records sont appliqués dans la zone `catholique.fr` côté Hybride Conseil. `Proxied` = uniquement pertinent si zone hébergée sur Cloudflare ; sinon « N/A ». Conserver TTL 3600 s sauf indication contraire.

| Type   | Nom                                              | Valeur                                                                                          | TTL  | Proxied | Justification                                          |
| ------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------ |
| CNAME  | `nimes-sud`                                      | `paroisse-nimes-sud.pages.dev`                                                                  | Auto | Oui¹    | Hébergement Cloudflare Pages, proxy edge.              |
| TXT    | `nimes-sud`                                      | `v=spf1 include:amazonses.com ~all`                                                             | 3600 | N/A     | SPF Resend (backend Amazon SES).                       |
| TXT    | `_dmarc.nimes-sud`                               | `v=DMARC1; p=quarantine; rua=mailto:dmarc@nimes-sud.catholique.fr; pct=100; aspf=s; adkim=s`    | 3600 | N/A     | DMARC strict aligné SPF + DKIM.                        |
| CAA    | `nimes-sud`                                      | `0 issue "pki.goog"`                                                                            | 3600 | N/A     | Cloudflare Universal SSL via Google Trust Services.    |
| CAA    | `nimes-sud`                                      | `0 issue "letsencrypt.org"`                                                                     | 3600 | N/A     | Fallback Let's Encrypt si Google indisponible.         |
| CAA    | `nimes-sud`                                      | `0 issuewild ";"`                                                                               | 3600 | N/A     | Interdit les wildcards (pas besoin).                   |
| CNAME  | `mail.nimes-sud`                                 | `feedback-smtp.eu-west-1.amazonses.com` (return-path) ou laissé Resend wizard                   | 3600 | Non     | Sous-domaine dédié envoi email.                        |
| TXT    | `mail.nimes-sud`                                 | `v=spf1 include:amazonses.com ~all`                                                             | 3600 | N/A     | SPF sender.                                            |
| TXT    | `resend._domainkey.mail.nimes-sud`               | `v=DKIM1; k=rsa; p=<CLÉ_RESEND>`                                                                | 3600 | N/A     | DKIM Resend (clé fournie par dashboard).               |
| MX     | `bounces.mail.nimes-sud`                         | `feedback-smtp.eu-west-1.amazonses.com` (priorité 10)                                           | 3600 | N/A     | Return-Path Resend.                                    |
| CNAME  | `search.nimes-sud` (optionnel, story 8.7)        | `paroisse-nimes-sud-search.fly.dev`                                                             | 3600 | Non     | Custom domain Meilisearch (Fly.io cert auto).          |

¹ Cloudflare Pages exige CNAME non-proxied côté zone externe ; si Hybride utilise sa propre zone, le proxy n'est pas géré côté Cloudflare → laisser `Proxied: No`. Vérifier après création du custom domain Pages.

### Redirections — matrix

| De                                              | Vers                                            | Type | Niveau               | Justification                                         |
| ----------------------------------------------- | ----------------------------------------------- | ---- | -------------------- | ----------------------------------------------------- |
| `http://nimes-sud.catholique.fr/*`              | `https://nimes-sud.catholique.fr/*`             | 308  | Cloudflare edge      | Always Use HTTPS.                                     |
| `https://paroisse-nimes-sud.pages.dev/*` (prod) | `https://nimes-sud.catholique.fr/*`             | 301  | `middleware.ts` Next | Canonicalisation, éviter duplicate SEO.               |
| `https://www.nimes-sud.catholique.fr/*`         | `https://nimes-sud.catholique.fr/*`             | 301  | `_redirects` Pages   | Sécurité si jamais le record est créé par erreur.     |
| `https://nimes-sud.catholique.fr/index.html`    | `https://nimes-sud.catholique.fr/`              | 301  | `_redirects` Pages   | Hygiène URL Next.js.                                  |
| `https://nimes-sud.catholique.fr/<path>/`       | `https://nimes-sud.catholique.fr/<path>`        | 301  | Next config          | Trailing slash policy (Next default).                 |
| Vieux WP diocèse `*paroisses/nimes-sud*` (TBD)  | URLs équivalentes nouvelles                     | 301  | `_redirects` Pages   | Préserver le PageRank si pages migrées.               |

### Hiérarchie middleware vs `_redirects`

- `_redirects` Cloudflare Pages : préféré pour règles statiques (path-based, host-based simples).
- `middleware.ts` : nécessaire pour règles avec logique conditionnelle (env preview vs prod, headers conditionnels, `X-Robots-Tag` dynamique).
- Ordre d'exécution : `_redirects` s'applique **avant** middleware Next. Documenter dans `domain-setup.md`.

### Cloudflare Pages — paramètres custom domain

- Build command : `pnpm build:cf` (inchangé).
- Output directory : `.vercel/output/static` (inchangé, Next on Pages adapter).
- Compatibility flags : `nodejs_compat` (déjà story 1.1).
- Environment variables production :
  - `NEXT_PUBLIC_SITE_URL=https://nimes-sud.catholique.fr`
  - `NEXT_PUBLIC_CANONICAL_HOST=nimes-sud.catholique.fr`
- Environment variables preview :
  - Aucune surcharge `NEXT_PUBLIC_SITE_URL` (laisser fallback host header ou `pages.dev`).

### Project Structure Notes

```
middleware.ts                                        (modifié — canonical redirect + noindex preview)
public/_redirects                                    (nouveau ou étendu)
public/manifest.json                                 (modifié — start_url/scope/id)
public/sw.js                                         (modifié — SW_VERSION bump)
app/sitemap.ts                                       (vérifier env-based URL)
app/robots.ts                                        (vérifier prod vs preview)
app/api/health/route.ts                              (vérifier existence pour uptime check)
lib/cors/origin.ts                                   (nouveau — helper allowlist)
lib/email/send.ts                                    (modifié — From/Reply-To canoniques)
scripts/ops/dns-health.ts                            (nouveau — script ops)
scripts/audit/broken-links.ts                        (nouveau — crawl post-bascule)
tests/e2e/domain.spec.ts                             (nouveau)
tests/integration/cors-strict.test.ts                (nouveau)
docs/runbooks/dns-records.md                         (mis à jour, file existant)
docs/runbooks/domain-setup.md                        (nouveau)
docs/runbooks/domain-rollback.md                     (nouveau)
docs/decisions/ADR-056-domain-sous-domaine-vs-tld.md (nouveau)
docs/decisions/ADR-057-redirects-wordpress-mapping.md (nouveau)
```

### References

- [Cloudflare Pages — Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/).
- [Cloudflare SSL/TLS — Full (strict)](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/full-strict/).
- [HSTS Preload List submission](https://hstspreload.org/).
- [Resend — Domain verification](https://resend.com/docs/dashboard/domains/introduction).
- [CAA records — RFC 8659](https://datatracker.ietf.org/doc/html/rfc8659).
- [docs/runbooks/dns-records.md] — état actuel (à compléter).

### Library/Framework Requirements

- Aucune nouvelle dépendance npm.
- Outils ops externes : `dig`, `curl`, `openssl s_client`, SSLLabs (web), mail-tester (web), UptimeRobot (web).

### Testing Requirements

- Playwright e2e (`tests/e2e/domain.spec.ts`) exécuté contre prod après bascule (job CI `post-deploy-smoke`).
- Vitest integration pour CORS.
- Coverage non applicable (config/infra).
- Broken-links report : 0 cassé ou justifié (lien externe mort accepté avec note).

## Security Requirements

- **TLS 1.2 minimum**, TLS 1.3 préféré.
- **HSTS** : `max-age=31536000; includeSubDomains; preload` + soumission liste preload.
- **CAA** restreint aux issuers utilisés (pki.goog + letsencrypt.org).
- **CSP** (story 9.4) inchangé mais vérifier que `connect-src` inclut `https://nimes-sud.catholique.fr` et `wss://` pour Supabase Realtime.
- **Cookies** : pas de `Domain` attribute, préfixe `__Host-` sur cookies de session sensibles.
- **CORS** strict (allowlist `nimes-sud.catholique.fr` uniquement pour endpoints privés).
- Pas de fuite d'info dans les headers (`X-Powered-By` retiré, `Server` masqué par Cloudflare).
- Audit log Pino sur changement DNS (manuel) et activation custom domain (capture dashboard jointe au PR).

## Performance Budget

- **Latence edge ajoutée** par CNAME proxied : `< 5 ms` (Cloudflare anycast).
- **Handshake TLS 1.3** : `< 100 ms` p95 (premier visiteur, 0-RTT possible).
- **Time to First Byte (TTFB)** sur `/` : pas de régression > 50 ms vs `.pages.dev`.
- Lighthouse mobile score post-bascule : **≥ 90** sur Performance, **100** sur Best Practices, **100** sur SEO.
- Aucune ressource bloquante supplémentaire introduite.

## Observability Requirements

- Pino logs (story 9.8) : `domain.redirect.canonical` (host non canonique détecté), `domain.preview.noindex` (preview servie).
- UptimeRobot 3 checks (cf. AC-12) → webhook Sentry.
- Cloudflare Analytics : monitorer le ratio requêtes `nimes-sud.catholique.fr` vs `pages.dev` post-bascule (devrait tendre vers 100/0 en 30 j).
- DNS health cron horaire (script ops) → log + alert si CNAME résout ≠ `pages.dev`.
- SSL expiry (Cloudflare géré, alerte interne 30 j avant si custom cert un jour).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass
- [ ] Middleware Edge runtime compatible (no Node API)

**DNS & SSL**
- [ ] Tous les records appliqués + propagés 5 résolveurs
- [ ] SSLLabs grade **A+** (rapport joint)
- [ ] HSTS preload soumis (status « Pending » accepté)
- [ ] `dig CAA nimes-sud.catholique.fr` retourne les 3 records attendus

**Email**
- [ ] Domaine Resend *Verified*
- [ ] mail-tester.com **≥ 9/10** (rapport joint)
- [ ] Envoi test vers Gmail, Outlook, ProtonMail → inbox (pas spam)

**Tests**
- [ ] `tests/e2e/domain.spec.ts` 100 % vert
- [ ] `tests/integration/cors-strict.test.ts` 100 % vert
- [ ] `scripts/audit/broken-links.ts` : 0 cassé interne
- [ ] PWA installable sur 3 devices (captures jointes)

**Monitoring**
- [ ] 3 UptimeRobot checks actifs + alerte testée
- [ ] DNS health cron actif
- [ ] Alerte SSL expiry configurée

**SEO**
- [ ] Sitemap accessible et URLs canoniques
- [ ] robots.txt prod = Allow, preview = Disallow
- [ ] Google Search Console vérifié + sitemap soumis
- [ ] Canonical tags présents sur 5 pages échantillon

**Documentation**
- [ ] `docs/runbooks/dns-records.md` à jour
- [ ] `docs/runbooks/domain-setup.md` complet
- [ ] `docs/runbooks/domain-rollback.md` complet (TTL pré-baisse, étapes revert)
- [ ] ADR-056 + ADR-057

**PR**
- [ ] Capture dashboard Cloudflare Pages (custom domain Active + SSL Active)
- [ ] Rapport SSLLabs HTML (grade A+)
- [ ] Rapport mail-tester.com (≥ 9/10)
- [ ] Capture `dig` 5 résolveurs (Google/CF/OpenDNS/Quad9/AdGuard)
- [ ] Capture installation PWA 3 devices
- [ ] Rapport `broken-links.ts` (JSON)
- [ ] Capture Google Search Console (propriété vérifiée + sitemap soumis)
- [ ] Capture HSTS Preload submission

## Dev Agent Record

### Agent Model Used
_À remplir._

### Debug Log References
_À remplir._

### Completion Notes List
_À remplir._

### File List
_À remplir._

### Review Findings
_À remplir._

## Change Log
- 2026-05-13 : Story créée pour Epic 9 (mise en production).
