# Runbook — Ajouter une 6ᵉ paroisse

**Quand l'utiliser** : extension de l'ensemble pastoral à une paroisse supplémentaire (ou rebranding d'un slug existant).

## Pré-requis

- Slug **kebab-case, ASCII**, court, sans accent (ex: `manduel`, `garons`). Ne plus modifier après publication (impact SEO + URL stables).
- Nom complet, adresse postale, coordonnées GPS, photo de couverture haute résolution, couleur dominante hex.
- Horaires de messe régulières (été + hiver) au format `HorairesSchema` (cf. `lib/validation/horaires.ts`).

## Étapes (~30 min, 1 PR)

1. **Code — liste blanche** : ajouter le slug dans `lib/feed/params.ts` → `VALID_PAROISSES`. Cette constante est la source de vérité pour la validation des paramètres `?paroisse=` partout (home, démarches, équipe, sitemap).
2. **Code — pages générées statiquement** : aucun changement nécessaire — `app/(frontend)/paroisses/[slug]/page.tsx` utilise `generateStaticParams()` qui lit dynamiquement les paroisses publiées en DB. Idem pour sitemap (`lib/sitemap/get-paroisses.ts`).
3. **CMS — créer le document** : `/admin/collections/paroisses` → "Créer". Renseigner tous les champs (slug, nom, adresse, coord. GPS, couleur, horairesEte, horairesHiver, horairesActifs, ordreAffichage). Le slug doit **strictement** correspondre à celui ajouté en (1).
4. **Tests** : ajouter le nouveau slug dans le tableau parametric des tests e2e `paroisses-page.spec.ts` (si présent). Faire tourner `pnpm test` + `pnpm e2e`.
5. **CGU / mentions légales** : si la paroisse a son propre RGPD ou DPO différent, mettre à jour `globals/MentionsLegales`.
6. **Newsletter / digest** : aucune action — les jobs hebdomadaires lisent toutes les paroisses publiées (cf. `lib/digest/build-recipients.ts`).
7. **Search / sitemap** : invalider manuellement le cache après publication (ou attendre 1h TTL) :
   - `curl -X POST $SITE_URL/api/revalidate -H 'x-token: <secret>' -d 'tag=sitemap:paroisses'`
   - Ou simplement publier une annonce sur la nouvelle paroisse → hook `afterChange` revalide.

## Points de vigilance

- **Migration Payload** : si on ajoute un champ Paroisse, créer une migration (`pnpm payload:migrate:create`). Ne **jamais** modifier le schéma Postgres à la main.
- **SEO** : Google indexera la nouvelle URL dans les 24-72h. Soumettre manuellement `/paroisses/<slug>` via Search Console pour accélérer.
- **Cache TTL** : sans hook de revalidation déclenché, les pages home/sitemap mettent jusqu'à 1h à refléter le nouveau slug.
- **Brand assets** : la couleur de paroisse est utilisée dans la home (intention du jour, feed, hero). Tester le contraste WCAG AAA (`docs/runbooks/wcag-aaa.md` à créer).
