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

---

## Sous-domaine email

`mail.nimes-sud.catholique.fr` — utilisé pour l'envoi via Resend.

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
```

Outil de vérification complète : [MXToolbox](https://mxtoolbox.com/SuperTool.aspx)

---

## Staging (pages.dev)

En attendant le domaine prod, Resend peut être configuré sur `paroisse-nimes-sud.pages.dev`.
Ce sous-domaine Cloudflare est géré directement dans le dashboard Cloudflare Pages — pas de DNS à configurer manuellement.
