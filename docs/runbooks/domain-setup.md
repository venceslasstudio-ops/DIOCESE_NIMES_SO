# Runbook — Domain Setup (story 9.6)

Mise en production du domaine `nimes-sud.catholique.fr` sur Cloudflare Pages.

---

## Contexte

- **Domaine cible** : `nimes-sud.catholique.fr` (sous-domaine du diocèse de Nîmes, zone `catholique.fr` gérée par Hybride Conseil).
- **Hébergement** : Cloudflare Pages, projet `paroisse-nimes-sud`.
- **Branche production** : `main` → `nimes-sud.catholique.fr`.
- **Previews** : `*.paroisse-nimes-sud.pages.dev` (non indexées).

---

## Ordre des opérations

### 1. Coordination diocèse (J-7)

1. Rédiger le ticket Hybride Conseil avec la table des records DNS (cf. `dns-records.md`).
2. Obtenir la validation écrite de l'administrateur diocèse.
3. Confirmer la fenêtre de bascule (mardi 10h–12h, trafic faible).

### 2. Cloudflare Pages — Custom Domain (J-2)

1. Dashboard Cloudflare Pages → `paroisse-nimes-sud` → Custom domains.
2. Ajouter `nimes-sud.catholique.fr`.
3. Attendre le statut **Active** (validation CNAME).
4. Branch `main` → mappée au custom domain.

### 3. SSL/TLS (J-2)

1. Cloudflare Dashboard → `nimes-sud.catholique.fr` → SSL/TLS.
2. Mode : **Full (strict)**.
3. TLS minimum : **1.2**.
4. **Always Use HTTPS** : ON.
5. HSTS : `max-age=63072000; includeSubDomains; preload`.
6. Soumission HSTS Preload List : `https://hstspreload.org/?domain=nimes-sud.catholique.fr`.

### 4. Variables d'environnement (J-1)

Cloudflare Pages → Settings → Environment Variables :

| Variable                     | Production                        | Preview                      |
| ---------------------------- | --------------------------------- | ---------------------------- |
| `NEXT_PUBLIC_SITE_URL`       | `https://nimes-sud.catholique.fr` | laisser vide (fallback host) |
| `NEXT_PUBLIC_CANONICAL_HOST` | `nimes-sud.catholique.fr`         | —                            |

### 5. Redéploiement (J-0)

```bash
# Trigger build
gh workflow run deploy.yml --ref main
```

Attendre que le statut Pages soit **Success**.

### 6. Vérification post-bascule

```bash
# DNS
dig CNAME nimes-sud.catholique.fr
dig TXT nimes-sud.catholique.fr
dig CAA nimes-sud.catholique.fr

# SSL
openssl s_client -connect nimes-sud.catholique.fr:443 -servername nimes-sud.catholique.fr </dev/null

# Redirection
curl -I -s http://nimes-sud.catholique.fr/ | grep -i location
curl -I -s -H "Host: paroisse-nimes-sud.pages.dev" https://paroisse-nimes-sud.pages.dev/ | grep -i location

# Robots
curl -s https://nimes-sud.catholique.fr/robots.txt | head

# Sitemap
curl -s https://nimes-sud.catholique.fr/sitemap.xml | head
```

---

## Hiérarchie : `_redirects` vs `middleware.ts`

- `_redirects` Cloudflare Pages s'applique **avant** le middleware Next.js.
- `_redirects` gère les règles statiques (www → canonique, index.html → /).
- `middleware.ts` gère les règles dynamiques (env preview vs prod, headers conditionnels, canonical redirect pages.dev).

---

## Références

- `dns-records.md` — table complète des records DNS.
- `domain-rollback.md` — procédure de retour arrière.
- Story 9.6 — configuration complète du domaine.
