# Runbook RGPD — Vie de la Paroisse

## Contexte

La collection `vie-paroisse` stocke des données à caractère personnel sensibles (décès, mariages, baptêmes). Ce runbook couvre les procédures opérationnelles liées aux droits RGPD.

## Droit à l'effacement (Article 17)

### Déclencheur

Demande explicite d'une personne ou de sa famille via le formulaire de contact ou email à l'administrateur paroissial.

### Procédure

**Étape 1 — Identifier et noter l'enregistrement**

```bash
# Depuis l'admin Payload : Collections > Vie de la paroisse
# Rechercher par nom et date, noter :
# - l'ID du document
# - l'URL de la photo (si présente) depuis le champ photo → copier l'URL Supabase Storage
```

**Étape 2 — Enregistrer dans audit_log avant suppression**

```sql
-- À exécuter dans Supabase SQL Editor AVANT la suppression
INSERT INTO audit_log (action, entity_type, entity_id, photo_url, ticket_support, operator_id, created_at)
VALUES (
  'RGPD_ERASURE_REQUEST',
  'vie-paroisse',
  <id_document>,
  '<url_photo_ou_null>',
  '<ref_ticket_support>',
  <id_operateur>,
  NOW()
);
```

**Étape 3 — Supprimer le document Payload**

Depuis l'admin Payload : ouvrir le document → bouton "Supprimer".

Ou via API :

```bash
curl -X DELETE https://<domain>/api/vie-paroisse/<id> \
  -H "Authorization: Bearer <token>"
```

**Étape 4 — Supprimer la photo de Supabase Storage**

Si une URL de photo a été notée à l'étape 1 :

```bash
# Via le dashboard Supabase : Storage > medias > trouver et supprimer le fichier
# Ou via l'API Storage Supabase si automatisé
```

**Étape 5 — Confirmation**

Répondre au demandeur sous 30 jours (délai légal RGPD) en confirmant la suppression. Conserver uniquement la trace dans `audit_log` (sans le contenu supprimé).

---

## Demande de rectification (Article 16)

Modifier l'enregistrement dans l'admin Payload. Si la modification concerne le `nomPrincipal`, le slug sera régénéré automatiquement à la prochaine sauvegarde.

---

## Demande d'accès (Article 15)

Exporter le document via l'API Payload :

```bash
curl https://<domain>/api/vie-paroisse/<id> \
  -H "Authorization: Bearer <token-admin>"
```

---

## Consentement photo

- `consentementPhoto: false` → la photo n'est **jamais** exposée dans les réponses API publiques (hook `afterRead`).
- `consentementPublication: false` → le nom complet est masqué côté serveur (`getNomAffiche`), seul `"Prénom I."` est affiché.
- Ces règles sont enforced côté serveur — aucun contournement possible côté client.

---

## Contact DPO

En cas de doute sur une procédure, contacter le responsable de traitement du diocèse de Nîmes.
