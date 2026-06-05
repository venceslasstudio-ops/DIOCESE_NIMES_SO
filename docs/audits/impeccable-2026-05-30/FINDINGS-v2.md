# Audit impeccable v2 — synthèse 5 sub-agents post-swap direction-2

**Date** : 2026-05-30
**Contexte** : après commit `feat(design): reset on direction-2 — deep teal spine + Fraunces` (Étape 5A), 5 sub-agents Claude ont audité en parallèle les 24 routes publiques contre le mock `direction-2-lumineux.png`. **200+ actions précises** identifiées.

Cette synthèse priorise par **impact × risque × routes touchées**. Le plan d'exécution descend en 5 sprints.

---

## 🚨 P0 bugs bloquants (5 fixes)

| #   | Bug                                                                                                                                                                                            | Route                    | Fichier:ligne                                           | Sévérité             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------- | -------------------- |
| B1  | **Liens footer cassés** sur `/connexion` : `/mentions-legales` au lieu de `/cgu`, et `/confidentialite` (404) au lieu de `/politique-de-confidentialite`                                       | `/connexion`             | `app/(frontend)/connexion/page.tsx:31-32`               | 🔴 P0                |
| B2  | **Checkbox consent newsletter invisible** : `<input type="checkbox" style={{display:'none'}} />` + span aria-hidden sans state visible coché/décoché → consentement RGPD non-prouvable côté UI | `/newsletter`            | `app/(frontend)/newsletter/newsletter-form.tsx:385-407` | 🔴 P0 bloquant légal |
| B3  | **`font-serif` Tailwind = Georgia** au lieu de Fraunces sur /prier/intentions h1 et citation biblique                                                                                          | `/prier/intentions`      | `app/(frontend)/prier/intentions/page.tsx:20-28`        | 🔴 P0 brand cassé    |
| B4  | **Fichier zombie 92 lignes** `evenement-card.tsx` jamais utilisé (Tailwind + `bg-slate-100` hardcoded)                                                                                         | `/communaute/calendrier` | `components/communaute/calendrier/evenement-card.tsx`   | 🟠 P0 dette          |
| B5  | **`aria-hidden + sr-only` ensemble** sur /equipe → caché à TOUT LE MONDE (lecteur d'écran + visuel)                                                                                            | `/equipe`                | `app/(frontend)/equipe/page.tsx:460-462`                | 🔴 P0 a11y           |

---

## 🎯 P0 identité de marque (composants spine)

Ces 7 actions affectent **toutes les routes** simultanément via les primitives ou via les composants globaux. ROI maximal.

| #   | Action                                                                                                                                    | Routes impactées            | Effort |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------ |
| I1  | **Wordmark Fraunces inline single-line** (au lieu de stacked 13/11px + logo carré) avec eyebrow sage "Ensemble paroissial"                | 100%                        | S      |
| I2  | **Pill active = couleur paroisse** (pas `--c-secondary` noir, pas `--c-primary` uniforme) → chaque paroisse incarne son identité          | 100%                        | S      |
| I3  | **PILL_COLORS prier-hero migrate to CSS vars** (hex hardcoded → tokens) → fix dark mode + cohérence                                       | /prier                      | S      |
| I4  | **`SectionHead` primitive : eyebrow uppercase → h2 Fraunces 22px** (déjà fait Étape 3, à vérifier post-swap)                              | /dons /equipe /vie-paroisse | S      |
| I5  | **Token sage → primary-soft sur Saint card** : l'or est réservé à la couleur liturgique "Or", l'utiliser pour le Saint vole la sémantique | /prier /home                | S      |
| I6  | **font-variation-settings: 'opsz' 144** sur tous h1/h2 Fraunces (signature direction-2, jamais appliqué)                                  | 100%                        | S      |
| I7  | **Couleur paroisse découplée de type contenu** sur `AnnonceCard` badge type et `SearchResultsClient` INDEX_COLORS                         | /annonces /recherche        | S      |

---

## 🎨 P0 — Refonte 5 pages Newsletter (token escape critique)

5 fichiers utilisent des classes Tailwind raw hors marque : `bg-violet-600`, `text-stone-900`, `text-violet-600`, `border-violet-200`, `focus:ring-violet-500` + emojis 🎉 ✨ 👋 ⏳ ❌ 📭.

| Page                                       | Anti-patterns                                                | Action                                                                 |
| ------------------------------------------ | ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `newsletter/confirmation-reussie/page.tsx` | bg-violet-600 + 🎉 + text-stone                              | Refonte avec template Lumineux (cf. modèle dans FINDINGS-v2 §sprint 2) |
| `newsletter/deja-inscrit/page.tsx`         | bg-violet-600 + ✨ + text-stone                              | Variante succès sage                                                   |
| `newsletter/desabonne/page.tsx`            | violet outline + 👋 + stone                                  | Variante neutre + CTA "Se réinscrire"                                  |
| `newsletter/desabonnement/page.tsx`        | bg-stone-700 (acte irréversible sous-signalé) + ❌ + 👋 + 📭 | CTA confirmation `.btn-urgent` au lieu de stone-700                    |
| `newsletter/lien-invalide/page.tsx`        | ⏳ + focus:ring-violet + bg-violet-600 + input fantôme       | Form unifié avec `EmailInput` partagé                                  |

---

## 🏛️ P0 — EngagementHero pattern (5 pages)

Le mock direction-2 ouvre **toujours** par un hero teal pleine surface (`padding: 26px`, `border-radius: 28px`, radial gradient or+sage). Aucune des 5 pages du cluster Engagement ne le fait.

**Composant à créer** : `components/cluster-engagement/hero.tsx`

```tsx
<EngagementHero
  variant="teal" // ou "rouge" pour /veille-obseques
  eyebrow="Soutenir l'Église"
  title="Faire vivre nos paroisses"
  subtitle="Chaque don, petit ou grand, fait grandir nos cinq paroisses du Sud-Ouest nîmois."
/>
```

Routes :

- `/dons` — hero teal "Faire vivre nos paroisses" + promoting Denier en gospel-card secondaire teal-soft
- `/demarches` — hero teal "Démarches" + ParoisseSelector dessous
- `/equipe` — promote Curé doyen en hero teal-soft secondaire (DeanCard refactor)
- `/vie-paroisse` — hero ouverture + empty state actionnable "Annoncer un évènement"
- `/veille-obseques` — hero rouge gradient radial + numéro tel en Fraunces (pas mono)

---

## 🏠 P0 — Composition home (refondre Today strip + section feed)

D'après agent 1, sur /home 7+ zones consécutives écrasantes. Mock = 4 zones max.

1. **Today strip → gospel-card unique mock-style** (cf. mock direction-2 lignes 164-187) : supprime les 2 cards Intention+Saint juxtaposées, fusionne avec l'évangile dans une seule surface primary-soft.
2. **Supprimer section "Annonces récentes" + HomeFeedFilter** du home (redondant avec /annonces qui existe en standalone).
3. **SigninBanner sans backdrop-blur** (anti-glassmorphism critique.md).
4. **Decorative orphans cleanup** : ✠ glyph absolute today-strip + emoji ✝️ vie-paroisse.

---

## 🟠 P1 — Polish significatif (~30 actions)

### LegalPageLayout (touche /cgu, /mentions-legales, /politique-de-confidentialite)

- `font-bold` casse l'optical sizing de Fraunces → utiliser weight 500
- Footer "Version — — en vigueur depuis le —" doit avoir un fallback humain quand version/date null
- Ajouter `prose` overrides pour Fraunces h2/h3
- `max-width: 68ch` pour la lecture
- Card warm pour la méta version au lieu d'une ligne brute

### Empty states unifiés

4 empty states orphelins (`petite-annonce-empty`, `empty-calendrier`, `empty-benevolat`, `empty-groupes`) chacun avec son emoji et son paradigme. Créer **`<EmptyBrandState>`** partagé.

### Couleur paroisse infusée (pas seulement dot)

`components/feed/annonce-card.tsx:84-93` :

```diff
- background: 'var(--c-surface)',
+ background: 'color-mix(in srgb, ${paroisseColor} 4%, var(--c-bg))',
```

### Auto-scroll vers pill active

`components/parish-selector/parish-selector.tsx` : useEffect au mount qui scrollIntoView la pill active. Aujourd'hui tu arrives sur `?paroisse=saint-cesaire` et la pill est hors viewport.

### Halo paroisse hero plus saturé

`components/home/home-hero.tsx:108-112` : `color-mix 55%` invisible → `75%` + position `at 85% -10%` pour faire rentrer le halo dans la card.

### Hero CTA glassy

Mock direction-2 lignes 133-143 ajoute "Tous les horaires →" en pill `backdrop-filter: blur(8px)`. Pas présent sur HomeHero — rend le hero non-actionnable.

---

## 🧹 P1 — Anti-patterns récurrents à éradiquer cluster-wide

| Pattern                                                                                          | Routes touchées                                    | Fix global                  |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------- | --------------------------- |
| Footer 🙏 0 / 💬 0 placeholder mort                                                              | /annonces, /, /communaute/annonces                 | Masquer quand counts === 0  |
| FAB <44×44px                                                                                     | /communaute/annonces:67-83                         | Bump à 48×48 + sh-2         |
| Ghost buttons (search/filter sans onClick)                                                       | calendrier, benevolat, groupes, annonces-app-bar   | Câbler ou retirer           |
| ParishSelector visible sur routes périphériques (connexion, newsletter, recherche, offline, cgu) | 5 routes                                           | Conditionnel layout         |
| Em-dashes overuse hors body                                                                      | site-footer, footer-urgence-block, empty-home-feed | sed remplace                |
| Bouton CTA UPPERCASE shouty                                                                      | mission-cta, login-form                            | sentence-case               |
| Border cernage gris-bleu sur fond tinted                                                         | demarche-card                                      | `color-mix currentColor 8%` |
| ARIA tablist misuse (filter URL ≠ tabpanel)                                                      | /recherche facets                                  | role="group" + aria-pressed |

---

## 🛠️ P1 — Composants partagés à factoriser

| Composant                                                                    | Remplace                                                         | Effort |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ |
| `<EngagementHero variant="teal\|rouge">`                                     | À créer                                                          | M      |
| `<ParoisseSelector>` partagé                                                 | Dupliqué 4 fois (demarches, vie-paroisse, etc.)                  | M      |
| `<EmptyBrandState>`                                                          | 4 empty states orphelins                                         | S      |
| `<LiturgicalQuoteCard>`                                                      | Saint card + intention card + gospel band qui font la même chose | M      |
| `<LumineuxButton variants="primary\|ghost\|urgent">`                         | Tokens dupliqués 30+ fois inline                                 | M      |
| `<DestinationCard>`                                                          | secondaryDestinations + Messagerie inline                        | S      |
| `<LegalPageLayout>` refondu                                                  | Actuel `font-bold` qui casse Fraunces                            | S      |
| Utility CSS `.font-display-lg/md` avec `font-variation-settings: 'opsz' 144` | 30+ déclarations inline                                          | S      |
| Variable CSS `--nav-clearance: 90px`                                         | `paddingBottom: 90` répété 5+ fois                               | XS     |

---

## 📊 Score cluster vs cible

| Cluster                                                         | Score | Note                                                                             |
| --------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------- |
| Home + 5 paroisses                                              | 7/10  | Hero OK, today strip à refondre, eyebrows multipliés                             |
| Prier + homélies + intentions                                   | 5/10  | /intentions encore en `font-serif` + bg-violet !                                 |
| Communauté (hub + 5 sous-pages)                                 | 5/10  | Mix Tailwind/inline, 4 empty states différents, ghost buttons                    |
| Engagement (dons/demarches/equipe/vie-paroisse/veille-obseques) | 4/10  | Aucun hero teal, palette trop riche, fichiers morts                              |
| Périphérie (connexion/légales/search/offline/newsletter)        | 4/10  | Newsletter sous-pages catastrophe (bg-violet-600 + emojis), légales sans souffle |

**Score moyen** : 5/10. Cible direction-2 = 8.5/10. Gap = 3.5 points à combler via les 5 sprints ci-dessous.

---

## 🚀 Plan d'exécution — 5 sprints

### Sprint 1 — Identité de marque + bugs bloquants (~3h, P0)

1. **B1** Fix liens cassés footer `/connexion` (`/cgu` + `/politique-de-confidentialite`)
2. **B2** Fix checkbox consent newsletter visible (peer-checked Tailwind + state visible)
3. **B3** `font-serif` → `font-display` sur /prier/intentions h1 + citation
4. **B4** Supprimer fichier zombie `evenement-card.tsx`
5. **B5** Fix a11y aria-hidden + sr-only ensemble /equipe
6. **I1** Wordmark Fraunces inline single-line + eyebrow "Ensemble paroissial"
7. **I2** Pill active = couleur paroisse (parish-pill.tsx)
8. **I3** PILL_COLORS prier-hero → tokens CSS vars
9. **I5** Saint card sage-soft au lieu d'or
10. **I6** `font-variation-settings: 'opsz' 144` utility class globals.css

→ Commit Sprint 1 + screenshot checkpoint sur 10 routes représentatives.

### Sprint 2 — Refonte 5 pages Newsletter (~2h, P0)

11. Refactor `confirmation-reussie/page.tsx` template Lumineux
12. Refactor `deja-inscrit/page.tsx` variant succès sage
13. Refactor `desabonne/page.tsx` variant neutre + 2 CTA
14. Refactor `desabonnement/page.tsx` avec `.btn-urgent` confirm
15. Refactor `lien-invalide/page.tsx` avec `<EmailInput>` partagé
16. Confirmation sent (`newsletter-form.tsx`) deep-teal au lieu de violet

→ Commit Sprint 2 + screenshot 6 newsletter screens.

### Sprint 3 — EngagementHero + cluster Engagement (~4h, P0)

17. Créer `components/cluster-engagement/hero.tsx` (EngagementHero variant teal/rouge)
18. Appliquer sur `/dons` + promouvoir Denier en gospel-card secondaire
19. Appliquer sur `/demarches` + ParoisseSelector partagé
20. Appliquer sur `/equipe` (DeanCard en hero teal-soft)
21. Appliquer sur `/vie-paroisse` + empty state actionnable
22. Appliquer sur `/veille-obseques` (hero rouge + numéro tel Fraunces)
23. Restreindre palette /dons à 3 teintes (teal/sage/or)
24. Restreindre palette /demarches à 3 familles sacramentelles

→ Commit Sprint 3 + screenshot 5 routes engagement.

### Sprint 4 — Refonte home (~2h, P0)

25. Today strip → gospel-card unique (supprime 2 cards Intention+Saint juxtaposées)
26. Supprimer section "Annonces récentes" + HomeFeedFilter du home
27. SigninBanner sans backdrop-blur
28. Cleanup decorative orphans (✠ glyph today-strip + emoji ✝️ vie-paroisse)
29. Footer URGENCE retokenisé (sortir amber-50/amber-200 Tailwind)
30. EmptyHomeFeed refonte (suppression SVG zéro-comprise)

→ Commit Sprint 4 + screenshot home (5 paroisses).

### Sprint 5 — LegalPageLayout + empty states + cleanups finaux (~3h, P1)

31. `<LegalPageLayout>` refactor (font-bold → 500, fallback empty, max-width 68ch, prose Fraunces overrides)
32. Créer `<EmptyBrandState>` partagé + appliquer sur 4 empty states orphelins
33. Remove emojis everywhere (5 routes newsletter + 2 communauté empty states + 1 offline)
34. Ghost buttons cleanup (search/filter sans onClick) sur 4 routes
35. ParishSelector masqué sur routes périphériques (connexion, newsletter, recherche, offline, cgu) via layout segment
36. Auto-scroll vers pill active au mount
37. AnnonceCard footer 🙏 0 / 💬 0 masqué quand counts === 0
38. Em-dashes globaux remplacés dans copy

→ Commit Sprint 5 + recapture baseline complète + COMPARISON-v2.md.

---

**Total estimé** : 14h sur 5 sprints. Chaque sprint = 1 commit avec screenshots checkpoint pour validation utilisateur visuelle.

**Risque résiduel** : la refonte newsletter (Sprint 2) est cosmétique mais le bug consent checkbox (B2) bloque les inscriptions futures en cas d'audit RGPD. C'est le seul fix qui doit être validé tests E2E.
