# ADR-009 — Double opt-in obligatoire pour la newsletter

**Date :** 2026-05-11  
**Statut :** Accepté  
**Décideurs :** Samy (product), Venceslas Studio (tech)

---

## Contexte

La newsletter publique de la Paroisse Nîmes Sud-Ouest doit respecter le cadre réglementaire français (RGPD + recommandations CNIL) et maintenir une bonne réputation d'envoi email.

La question : **single opt-in** (inscription directe, confirmation immédiate) ou **double opt-in** (confirmation par clic dans un email) ?

---

## Décision

**Double opt-in obligatoire.** Toute inscription passe par :

1. Formulaire → status `pending_confirmation`
2. Email de confirmation envoyé
3. Clic sur le lien → status `confirmed`

---

## Justifications

### 1. CNIL / RGPD

La CNIL recommande explicitement le double opt-in pour les communications marketing et newsletters ([source](https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique)):

> "Il est recommandé de recourir au double opt-in pour s'assurer que le destinataire est bien le propriétaire de l'adresse email."

Sans double opt-in, on risque :

- Inscription de tiers à votre insu (violation de données)
- Impossibilité de prouver le consentement en cas de contrôle CNIL

### 2. Deliverability (réputation d'envoi)

Resend et les autres ESPs mesurent les taux de bounce et de complaint. Avec single opt-in :

- Fautes de frappe → bounces durs → dégradation reputation sender
- N'importe qui peut inscrire n'importe quelle adresse → risque de complaints

Avec double opt-in, la liste ne contient que des adresses validées → meilleur inbox placement.

### 3. Anti-spam / anti-bot

Le double opt-in empêche les inscriptions massives automatisées (même avec honeypot + rate-limit).

---

## Conséquences

**Positives :**

- Conformité CNIL/RGPD assurée, preuve de consentement horodatée en base
- Meilleure deliverability (inbox plutôt que spam)
- Liste "propre" — uniquement des adresses validées
- Protection contre les inscriptions malveillantes

**Négatives :**

- Friction légèrement plus élevée pour le fidèle (doit vérifier ses emails)
- Taux de conversion formulaire → inscrit confirmé < 100% (estimé 60-80%)
- Implémentation légèrement plus complexe

---

## Alternatives rejetées

**Single opt-in** — rejeté car :

- Non conforme aux recommandations CNIL
- Risque bounce élevé
- Pas de preuve de consentement robuste

**Double opt-in avec long délai d'expiration** — rejeté car :

- Token valable trop longtemps = risque de phishing
- 24h est le standard de l'industrie (Mailchimp, Brevo, etc.)
