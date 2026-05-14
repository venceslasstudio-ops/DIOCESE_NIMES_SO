# Runbook — DNS Records

Records DNS à appliquer lors de la mise en production du domaine (story 9.6).
Contact DNS : diocèse de Nîmes / Hybride Conseil.

> ⚠️ Ne pas modifier le domaine principal `nimes-catholique.fr` sans coordination avec Hybride Conseil (risque de conflit SPF/DKIM).

---

## Domaine principal

`nimes-sud.catholique.fr` → à créer comme sous-domaine du diocèse.

### Cloudflare Pages (hébergement)

| Type  | Nom         | Valeur                         | TTL  |
| ----- | ----------- | ------------------------------ | ---- |
| CNAME | `nimes-sud` | `paroisse-nimes-sud.pages.dev` | Auto |

### SPF (autorise Resend à envoyer depuis ce domaine)

| Type | Nom                       | Valeur                              | TTL  |
| ---- | ------------------------- | ----------------------------------- | ---- |
| TXT  | `nimes-sud.catholique.fr` | `v=spf1 include:amazonses.com ~all` | 3600 |

> Resend utilise Amazon SES en backend — l'include `amazonses.com` est correct.

### CAA (restriction des autorités de certification)

Cloudflare Universal SSL utilise Google Trust Services WE1 (ECDSA) avec fallback RSA.

| Type | Nom                       | Valeur                      | TTL  |
| ---- | ------------------------- | --------------------------- | ---- |
| CAA  | `nimes-sud.catholique.fr` | `0 issue "pki.goog"`        | 3600 |
| CAA  | `nimes-sud.catholique.fr` | `0 issue "letsencrypt.org"` | 3600 |
| CAA  | `nimes-sud.catholique.fr` | `0 issuewild ";"`           | 3600 |

> `issuewild ";"` interdit les certificats wildcard — nous n'en avons pas besoin.

---

## Sous-domaine email

`mail.nimes-sud.catholique.fr` — utilisé pour l'envoi via Resend.

### CNAME (Return-Path / sender domain)

| Type  | Nom              | Valeur                                  | TTL  |
| ----- | ---------------- | --------------------------------------- | ---- |
| CNAME | `mail.nimes-sud` | `feedback-smtp.eu-west-1.amazonses.com` | 3600 |

### SPF sender

| Type | Nom                            | Valeur                              | TTL  |
| ---- | ------------------------------ | ----------------------------------- | ---- |
| TXT  | `mail.nimes-sud.catholique.fr` | `v=spf1 include:amazonses.com ~all` | 3600 |

### DKIM (fourni par Resend après vérification de domaine)

Resend fournit ces records automatiquement dans son dashboard :

| Type | Nom                                              | Valeur                                       | TTL  |
| ---- | ------------------------------------------------ | -------------------------------------------- | ---- |
| TXT  | `resend._domainkey.mail.nimes-sud.catholique.fr` | `v=DKIM1; k=rsa; p=<CLE_FOURNIE_PAR_RESEND>` | 3600 |

### DMARC

| Type | Nom                              | Valeur                                                                      | TTL  |
| ---- | -------------------------------- | --------------------------------------------------------------------------- | ---- |
| TXT  | `_dmarc.nimes-sud.catholique.fr` | `v=DMARC1; p=quarantine; rua=mailto:dmarc@nimes-sud.catholique.fr; pct=100` | 3600 |

### Return-Path (MX pour les bounces)

| Type | Nom                                    | Valeur                                  | Priorité | TTL  |
| ---- | -------------------------------------- | --------------------------------------- | -------- | ---- |
| MX   | `bounces.mail.nimes-sud.catholique.fr` | `feedback-smtp.eu-west-1.amazonses.com` | 10       | 3600 |

---

## Vérification post-déploiement

```bash
# SPF
dig TXT nimes-sud.catholique.fr

# DKIM
dig TXT resend._domainkey.mail.nimes-sud.catholique.fr

# DMARC
dig TXT _dmarc.nimes-sud.catholique.fr

# MX bounces
dig MX bounces.mail.nimes-sud.catholique.fr

# CAA
dig CAA nimes-sud.catholique.fr
```

Outil de vérification complète : [MXToolbox](https://mxtoolbox.com/SuperTool.aspx)

---

## Staging (pages.dev)

En attendant le domaine prod, Resend peut être configuré sur `paroisse-nimes-sud.pages.dev`.
Ce sous-domaine Cloudflare est géré directement dans le dashboard Cloudflare Pages — pas de DNS à configurer manuellement.
