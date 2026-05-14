# Runbook — Domain Rollback (story 9.6)

Procédure de retour arrière en cas d'incident lors de la bascule vers `nimes-sud.catholique.fr`.

---

## Déclencheurs

- Site inaccessible depuis le domaine canonique (> 5 min).
- Erreurs SSL/TLS non résolues en < 15 min.
- Fonctionnalités critiques cassées (auth, messagerie, push).
- Dégradation Lighthouse > 20 points.

---

## Pré-requis (à préparer J-2)

1. **TTL DNS court** : si des records pré-existants sont modifiés, baisser leur TTL à **300 s** au moins 48h avant la bascule.
   > Non applicable ici (création de nouveau sous-domaine), mais à documenter pour les futures modifications.
2. **Communication** : préparer le message utilisateurs (email + notification push si possible).
3. **Dashboard ouvert** : avoir les onglets Cloudflare Pages et DNS prêts.

---

## Étapes de rollback

### 1. Désactiver le custom domain Cloudflare Pages

1. Cloudflare Pages Dashboard → `paroisse-nimes-sud` → Custom domains.
2. Supprimer `nimes-sud.catholique.fr` du projet.
3. Attendre propagation (quelques secondes à 2 min).

### 2. Revert DNS (coordonner Hybride Conseil)

1. Hybride Conseil : modifier le CNAME `nimes-sud` → `paroisse-nimes-sud.pages.dev` **ou** le supprimer.
2. Alternative : créer un CNAME temporaire `nimes-sud` → `paroisse-nimes-sud.pages.dev` si le custom domain est désactivé.
   > Si le custom domain est supprimé côté Pages, le CNAME `nimes-sud` → `paroisse-nimes-sud.pages.dev` suffit pour que le site reste accessible sur `*.pages.dev`.

### 3. Revert variables d'environnement

Cloudflare Pages → Settings → Environment Variables :

- Production : `NEXT_PUBLIC_SITE_URL` → `https://paroisse-nimes-sud.pages.dev` (ou laisser vide).
- Redéployer `main`.

### 4. Vérification

```bash
# Le domaine canonique doit renvoyer une erreur Cloudflare (522/523) ou NX
dig nimes-sud.catholique.fr

# pages.dev doit fonctionner
curl -s -o /dev/null -w "%{http_code}" https://paroisse-nimes-sud.pages.dev/
```

### 5. Communication

1. Notifier les utilisateurs que le site est temporairement accessible sur `paroisse-nimes-sud.pages.dev`.
2. Créer le ticket de suivi pour la prochaine tentative de bascule.

---

## Post-mortem

Dans les 24h suivant le rollback :

1. Documenter la cause racine dans Notion/Linear.
2. Mettre à jour ce runbook si des étapes manquaient.
3. Replanifier la bascule avec un plan de mitigation.

---

## Contacts

- **Hybride Conseil** (DNS) : ticket via interface diocèse.
- **Lead technique** : `[à compléter]`.
- **On-call** : `[à compléter]`.
