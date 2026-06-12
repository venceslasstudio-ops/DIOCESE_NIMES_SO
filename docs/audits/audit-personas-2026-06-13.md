# Audit multi-personas — 2026-06-13

5 auditeurs (navigateur réel, mobile 390×844, dev server) : Marie-Jeanne 71 ans (paroissienne
peu tech), Père Olivier 54 ans (prêtre pressé), Claire 38 ans (bénévole exigeante), QA
fiabilité, ingénieur perf + direction artistique. Preuves : `tmp/audit-*/` (screenshots).
Caveat : mesures perf en mode dev (relatif fiable, absolu gonflé).

## Verdict global

Le socle est sain : sécurité de surface verrouillée (toutes les API admin/modération en
401/403 sans session), zéro lien mort, zéro XSS, données réelles sur les écrans refondus,
cohérence de marque cross-face réussie, et l'inbox de modération est « le meilleur écran de
l'app » (2 taps pour approuver une intention). Mais **4 critiques bloquent une publication
sereine**, et la face contributeur reste « un formulaire de mairie bien habillé » (Claire) :
propre, mais sans la boucle de confiance d'une app sociale.

## CRITIQUES (bloquants)

| #   | Constat                                                                                                                   | Source       | Localisation                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------- |
| C1  | **Page détail événement crashe pour tous** (« Une erreur est survenue ») — `type: 'event'` invalide dans generateMetadata | Marie-Jeanne | `app/(frontend)/communaute/calendrier/[slug]/page.tsx:71`                    |
| C2  | **« Programmer » crashe le composer et détruit la saisie** (error boundary plein écran)                                   | Olivier      | composer + action `schedule`                                                 |
| C3  | **Logo contributeur = PNG 1024px de 2,5 Mo** chargé sur chaque page /c, affiché 36px                                      | Perf         | `components/contributeur/primitives.tsx` (CLogo) + favicon/apple-icon layout |
| C4  | **Aucun upload photo dans le composer** — cul-de-sac n°1 pour les bénévoles (le champ `image` existe côté Payload)        | Claire       | `/c/publier` (tous types)                                                    |

## MAJEURS

| #   | Constat                                                                                                                                                                                                            | Source                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------ |
| M1  | Édition = éjection vers l'admin Payload brut sur mobile (`adminHref` en dur) — abandon garanti                                                                                                                     | Claire + Olivier (`lib/contributeur/contenu-query.ts:66-68`) |
| M2  | Aucune confirmation après publication/soumission (`?created=1` jamais consommé) ; erreur « Vous devez être connecté » sans bouton Se connecter                                                                     | Claire + Olivier                                             |
| M3  | **Aucun téléphone/contact saisi pour les 5 paroisses** — seul numéro visible du site : l'astreinte obsèques. Donnée à saisir dans Payload (le champ et l'UI existent)                                              | Marie-Jeanne                                                 |
| M4  | HTML brut affiché dans le refrain du psaume (`R/ <p><strong>…`) — cœur d'usage senior                                                                                                                              | Marie-Jeanne (parsing AELF)                                  |
| M5  | 7 écrans /c encore mockups à chiffres inventés (equipe, feuille, newsletter, parametres, vie-paroisse/[id], moderation/audit, moderation/suspendus) — un modérateur réel déciderait sur un journal d'audit factice | Perf/DA                                                      |
| M6  | Face /c sans loading.tsx/Suspense/cache : navigation muette ~2 s, TTFB 0,3→11 s sous contention ; pool prod à revoir pour Vercel                                                                                   | Olivier + Perf                                               |
| M7  | Composer sans labels programmatiques (axe **critical**) + 1 contraste serious sur /c — cible AAA du projet                                                                                                         | QA                                                           |
| M8  | Soft-404 : pages introuvables en HTTP 200 (SEO + cache edge)                                                                                                                                                       | QA                                                           |
| M9  | Double inbox incohérente : cloche « Tout est lu » vs dashboard « 3 éléments attendent »                                                                                                                            | Olivier                                                      |
| M10 | Brouillon refusé sans date+paroisse+catégorie, pas d'autosave (`useFormDraft` existe, non branché) ; échec réseau silencieux à la soumission                                                                       | Claire + QA                                                  |

## MODÉRÉS / POLISH

- Date picker natif format US, pas de toasts ni press-states ni skeletons, aperçu qui fusionne
  les paragraphes, KPI « 1 248 » qui casse en deux lignes (Claire, Olivier, DA)
- Accueil paroissien : paroisse par défaut Bethléem, pilule sélecteur 24px, carte « prochaine
  messe » périmée 2-4 s après changement, « dans 1 jour » faux (Marie-Jeanne)
- Intentions : confirmation toast éphémère, lien enfoui sous 6 écrans de lectures (Marie-Jeanne)
- Em-dash résiduels (newsletter, vie-paroisse, dons…), marine v2 dans error.tsx/global-error.tsx,
  gradient /prier hors tokens B6, tokens aux noms menteurs (`surface-cream`→valeurs zinc) (DA)
- Requêtes : waterfall d'enrichissement dans getModerationInbox, pagination /c/contenu en
  sur-fetch ×6 collections, getCurrentUser depth 2 (Perf)
- PWA/offline non validable en dev (SW désactivé) — à tester sur build prod (QA)
- Mode démo : `?role=` perdu en navigation (identité instable) — dev only (Claire)

## Pistes d'amélioration proposées (3 lots)

**Lot A — Correctifs de publiabilité (1 journée)** : C1 crash événement, C2 crash Programmer
(+ persistance de saisie), C3 logo 2,5 Mo → WebP 72px, M4 HTML psaume, M7 labels a11y,
M8 vrais 404, M3 saisie des contacts paroisses (données, 15 min dans /admin).

**Lot B — Boucle de confiance contributeur (2-3 jours)** : C4 upload photo (compression
client + preview), M1 édition in-app (composer en mode édition `/c/publier?edit=`),
M2 écran de succès avec timeline de statut, M10 brouillon minimal + autosave (useFormDraft),
M6 loading.tsx + skeletons + cache court sur /c, M9 source unique pour les compteurs.

**Lot C — Polish & dette (1-2 jours)** : date picker FR, toasts/press-states, fidélité aperçu,
M5 bandeau « données de démonstration » sur les 7 mockups (ou câblage des 2 sensibles :
audit + suspendus), em-dash sweep + tokens renommés + marine v2 erreurs, optimisations
requêtes (Promise.all enrichissements, curseur pagination, depth getCurrentUser),
validation PWA sur build prod.
