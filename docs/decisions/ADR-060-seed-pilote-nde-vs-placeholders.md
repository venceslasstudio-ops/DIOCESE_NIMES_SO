# ADR-060 : Stratégie seed paroisse pilote NDE complet + placeholders 4 autres

## Contexte

Pour le go-live public de la plateforme Nîmes Sud-Ouest, il fallait choisir une stratégie de contenu initial qui soit à la fois crédible, réaliste et réalisable.

## Options envisagées

1. **All-or-nothing** — attendre que les 5 paroisses fournissent toutes leurs données avant ouverture.
   - ❌ Risque de blocage indéfini, pas de feedback utilisateur.
2. **Lorem Ipsum** — remplir toutes les pages avec du faux contenu.
   - ❌ Inacceptable pour un site d'Église ; nuit à la crédibilité et à l'expérience utilisateur.
3. **Pilote complet + placeholders** (choisi) — une paroisse pilote (Notre-Dame des Enfants) avec contenu réel complet, et 4 paroisses avec fiches minimales et bandeau "en cours d'enrichissement".
   - ✅ Démonstration immédiate de valeur.
   - ✅ UX sans pages vides.
   - ✅ Incitation pour les 4 paroisses à fournir leurs données.

## Décision

Adopter l'option 3. Créer un système de seed YAML versionné, idempotent, avec :

- `docs/seed-data/nde/` : contenu complet (fiche, équipe, 10+ groupes, 5-10 annonces, 30-50 événements RRULE, 8-12 homélies, intentions, vie paroisse, médias, feuille paroissiale).
- `docs/seed-data/{bethleem,caissargues,saint-pierre,saint-cesaire}/` : YAML minimal avec `statutEnrichissement: 'en-cours'`.
- Bandeau frontend conditionné à `statutEnrichissement !== 'complet'`.

## Conséquences

- Champ `statutEnrichissement` ajouté à la collection `Paroisses`.
- Scripts seed séparés (`seed:nde`, `seed:placeholders`, `seed:all`).
- Workflow de collecte documenté (`nde-collecte-template.md`) pour interviews curés.
- Obligation RGPD stricte sur la vie paroissiale (consentement requis).
