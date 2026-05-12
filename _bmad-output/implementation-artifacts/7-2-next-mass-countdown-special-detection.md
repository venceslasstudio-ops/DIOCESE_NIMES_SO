# Story 7.2 : Bloc « Prochain horaire » avec countdown et détection messe spéciale

Status: ready-for-dev

## Story

En tant que **paroissien**,
je veux **voir en haut de la page d'accueil l'heure et le lieu de la prochaine messe de ma paroisse, avec un countdown vivant ("dans 2h 14min"), et la détection automatique des messes spéciales (premier vendredi, jour de fête, Vigile pascale, etc.)**,
afin de **savoir en un coup d'œil quand est la prochaine célébration sans devoir parcourir un horaire ni interpréter un tableau**.

## Contexte et dépendances

- **Pré-requis** :
  - Story 1.6 (collection `Paroisses` + seed avec `horairesEte`/`horairesHiver`/`horairesActifs`).
  - Story 3.3 (calendrier liturgique annuel — fournit la liste des solennités/fêtes par date).
  - Story 4.1 (collection `Evenements` — les "messes spéciales" peuvent aussi être stockées comme événements de catégorie `messe-speciale`).
  - Story 7.1 (consomme `<NextMassCountdown>` dans le hero de la home).
- **Couplages** :
  - Story 7.6 (page SEO paroisse — y intègre aussi le bloc prochain horaire).
  - Story 8.1 (feuille paroissiale — utilise le même helper `getNextMass` pour la section horaires PDF).
- **Source de vérité** :
  - Horaires réguliers : `paroisses.horairesEte` / `horairesHiver` (JSON validé Zod par `lib/validation/horaires.ts`).
  - `paroisses.horairesActifs` (`'ete'` | `'hiver'`) — bascule explicite.
  - Messes spéciales : `Evenements` avec `categorie='messe-speciale'` ou flag dédié → cette story **définit** le contrat précis.
- **Hors-périmètre** :
  - Édition admin des horaires (déjà fait story 1.6).
  - Notification push de rappel messe (épic notifications, non couverte ici — peut être discutée en post-launch).
  - Multi-paroisse en mode `toutes` : on retourne la **plus proche** chronologiquement, **pas** une liste de 5.

## Acceptance Criteria

1. **AC-1 — Contrat de données `NextMassInfo`** :
   ```ts
   export interface NextMassInfo {
     paroisseSlug: string
     paroisseNom: string
     paroisseCouleur: string | null
     dateTime: string                       // ISO 8601 avec offset Europe/Paris
     /** Type d'horaire (régulier hebdomadaire vs spécial événementiel). */
     source: 'regulier' | 'special'
     /** Nom court ("Messe dominicale", "Messe de semaine — mer.", "Vigile pascale"). */
     label: string
     /** Si `special`, lien optionnel vers la page événement détaillée. */
     eventSlug: string | null
     /** Couleur liturgique du jour, si calculable. */
     couleurLiturgique: 'vert'|'violet'|'blanc'|'rouge'|'rose'|'noir'|null
     /** Saint ou fête du jour, si détecté via calendrier liturgique. */
     fete: string | null
     /** True si la messe est dans la fenêtre [now, now + 90 min] → "Bientôt" / "En cours". */
     imminent: boolean
     /** True si messe est terminée au moment du calcul (utile pour les composants downstream qui pourraient cacher le bloc). */
     finished: boolean
   }
   ```
   Type exporté depuis `lib/horaires/types.ts`.

2. **AC-2 — Helper `getNextMass(paroisseSlug | 'toutes', now)` côté serveur** :
   - Fichier : `lib/horaires/get-next-mass.ts`.
   - Signature : `getNextMass(opts: { paroisseSlug: string | 'toutes'; now?: Date }): Promise<NextMassInfo | null>`.
   - Retourne `null` uniquement si **aucune** messe trouvée dans la fenêtre `now → now + 14 jours` (ne devrait jamais arriver en prod ; capturer Sentry warn si ça arrive).
   - **Logique** :
     1. Récupère les 5 paroisses (cache 1h) ou 1 paroisse selon `paroisseSlug`.
     2. Récupère les `Evenements` `categorie='messe-speciale'` dont `startAt ∈ [now, now + 14j]`.
     3. Récupère le calendrier liturgique pour la fenêtre `[now, now + 14j]` (utilise `lib/liturgique/get-season-for-date` + table fixe des solennités fournie par story 3.3 — si pas exposée, créer `lib/liturgique/get-feast-for-date.ts`).
     4. **Construit une liste candidate** : pour chaque paroisse, expanser les horaires hebdomadaires sur les 14 prochains jours en `Date` Europe/Paris, en utilisant `horairesActifs` pour choisir été/hiver.
     5. **Surcharge spéciale** : si une `Evenement` `messe-speciale` tombe le même jour qu'un horaire régulier de la même paroisse et que les heures se chevauchent à ±30 min → **on remplace** le régulier par le spécial. Sinon, on ajoute le spécial à la liste.
     6. **Détection automatique de cas spéciaux** sans qu'un événement ait été créé :
        - **Premier vendredi du mois** : si l'horaire `vendredi` existe → marquer `label = 'Messe du premier vendredi'`, source reste `regulier`.
        - **Vigile pascale** (samedi Pâques) : si calendrier liturgique l'identifie → `label = 'Vigile pascale'`.
        - **Nuit de Noël** (24 décembre soir) : si horaire 18h+ ce soir-là OU événement présent → label spécifique.
        - **Pâques, Toussaint, Assomption, Ascension, Pentecôte, Immaculée Conception, Noël, Épiphanie, Ste Famille** : si horaire dominical ou férié → label = nom de la solennité.
        - Pour ces cas, `fete` = nom liturgique, `couleurLiturgique` = couleur de la fête.
     7. Trie par `dateTime` croissant, prend le premier non-`finished` (toléreance : on considère une messe `finished` quand `dateTime + 75 min < now`).
   - Tous les calculs en `Europe/Paris` avec `date-fns-tz` (vérifier que la lib est déjà présente ; sinon **utiliser uniquement** `Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris' })` + `Temporal` polyfill **non** retenu — préférer le minimalisme).
   - Performance : helper p95 ≤ **30 ms** (toutes données déjà cachées en amont).
   - **Pas de fetch réseau interne** au helper — il opère sur des données déjà fetchées par le caller. Caller responsable.

3. **AC-3 — Composant client `<NextMassCountdown>`** :
   - Fichier : `components/home/next-mass-countdown.tsx` (client `'use client'`).
   - Props : `{ initial: NextMassInfo | null; locale?: 'fr-FR' }`.
   - Layout :
     - **Mobile** : conteneur `rounded-2xl border border-white/8 bg-card/60 backdrop-blur-sm px-4 py-3`, hauteur `min-h-[88px]`. Format : ligne 1 = "Prochaine messe" en label 12 px caps + dot couleur liturgique 8 px ; ligne 2 = `<time>` 18 px gras (date courte + heure) ; ligne 3 = countdown 14 px + label messe.
     - **Desktop** : layout horizontal compact (icône cloche + label + heure + countdown + nom paroisse), même conteneur.
   - **Countdown actualisé** :
     - Tick à **1 minute** quand `> 1h` restant.
     - Tick à **5 secondes** quand `≤ 1h` restant (mode imminent).
     - Tick à **1 seconde** quand `≤ 5 min` restant.
     - Au moment T0, le label devient "Messe en cours" pendant 75 min (durée typique célébration), puis le composant déclenche un fetch côté client `/api/horaires/next-mass?paroisse=<slug>` pour récupérer la prochaine messe **sans recharger la page** (1 seul refresh, pas de polling).
   - Formats d'affichage :
     - Si messe **aujourd'hui** : `Aujourd'hui 18h30 — dans 2h 14min`.
     - Si messe **demain** : `Demain 10h00 — dans 18 h`.
     - Si messe **dans la semaine** : `Mercredi 18h00 — dans 3 j`.
     - Si messe **dans > 7 j** : `Sam. 23 mai 18h30 — dans 11 j` (capable de gérer l'absence de messe semaine pour certaines paroisses).
   - Animation tick : transition `opacity` 200ms `ease-out` sur le countdown text uniquement. **Désactivée sous `prefers-reduced-motion`**.
   - Si `initial === null` (cas dégradé) → afficher un message statique : `« Horaires : <Settings.messesInfoUrl> »` (lien externe), pas de countdown.

4. **AC-4 — Endpoint client `/api/horaires/next-mass`** :
   - Route `app/api/horaires/next-mass/route.ts` GET.
   - Query : `?paroisse=<slug | toutes>`.
   - Auth : non requis (lecture publique).
   - Validation Zod : slug ∈ liste paroisses connue OR `toutes`.
   - Cache CDN : `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` (la prochaine messe ne change pas à la seconde).
   - Réponse 200 : `NextMassInfo | null`.
   - Réponse 422 si slug invalide.
   - Rate-limit : **non** (cache CDN suffit ; pas d'effet de bord).
   - Response p95 ≤ **60 ms**.

5. **AC-5 — Détection "messe imminente" et CTA** :
   - Si `imminent === true` (dans les 90 min) :
     - Le composant affiche un badge `« Bientôt »` (orange/jaune accent — pas le rouge réservé urgence).
     - Sous le countdown, un mini-CTA `« Itinéraire »` qui ouvre Google Maps avec les coordonnées GPS de la paroisse (`paroisse.coordonneesGps.lat,lng`) ou l'adresse texte si GPS absent. Lien `https://www.google.com/maps/dir/?api=1&destination=<encoded>`.
     - Sur iOS, détecter `userAgent` (côté serveur via `next/headers`) et prefer `maps://` (URL scheme Apple Maps) — fallback Google si non iOS.
   - Si `imminent === false` :
     - Pas de CTA itinéraire (réduit le bruit visuel sur la home).
   - Le badge doit avoir contraste 7:1 (utiliser token `--color-warning` défini design.md, vérifier contraste sur fond dark ET light).

6. **AC-6 — Détection vacances/exceptions** :
   - Si `Paroisses.adoration`, `confession`, `chapelet` contiennent du texte structuré, **ne pas** les inclure dans `getNextMass` (qui se concentre sur les messes).
   - Si une `Evenement` `categorie='annulation-messe'` (nouvelle valeur d'enum à ajouter **côté Story 4.1 dette critique** — créer un TODO dans story 4-A si manquant) est présente pour la date/heure d'un horaire régulier → on **skip** cet horaire et on cherche le suivant.
   - Documenter le contrat exact dans `docs/architecture/horaires-messes.md`.

7. **AC-7 — A11y AAA** :
   - `<time datetime="2026-05-13T18:30:00+02:00">Aujourd'hui 18h30</time>` valide.
   - Countdown annoncé via `aria-live="polite"` **uniquement** quand il passe à un palier (1h, 30min, 5min, "en cours"), **pas** à chaque tick — sinon le lecteur d'écran spam l'utilisateur. Mécanisme : maintenir un `lastAnnounceLevel` state ; ne mettre à jour `aria-live` que lors d'un changement de palier.
   - Le badge `« Bientôt »` a `aria-label="Messe imminente, dans moins de 90 minutes"`.
   - Le CTA itinéraire : `<a aria-label="Ouvrir l'itinéraire vers <paroisse> dans une nouvelle application">`.
   - Test axe AAA : 0 violation.
   - Test navigation clavier : le bloc countdown est focusable si interactif (badge + CTA itinéraire), sinon non-focusable.

8. **AC-8 — Précision horaire & DST** :
   - Tous les calculs respectent **strictement** `Europe/Paris` (pas `UTC` ni `local browser`).
   - DST (changement d'heure mars/octobre) : tester que la veille du changement d'heure, le calcul reste cohérent. Vitest fixture date 2026-03-28 20:00 Europe/Paris (dernière nuit avant DST printemps).
   - L'horloge serveur peut être en UTC ; le helper convertit. L'horloge cliente n'est **jamais** source de vérité → le countdown calcule `target - clientNow` mais l'initial `target` est SSR (envoyé en ISO offset).
   - Si l'utilisateur a son téléphone réglé sur un autre fuseau (voyage), `clientNow` reste correct car JS `Date.now()` est UTC interne.

9. **AC-9 — Tests** :
   - **Unit** `lib/horaires/get-next-mass.test.ts` (Vitest, fixtures fakeTimer) :
     - Aucune paroisse → null.
     - Une paroisse avec horaire dominical 10h00 le dimanche, now=samedi 18h00 → next = dimanche 10h.
     - now=dimanche 11h45 (messe finished à 11h15) → next = mercredi 18h (semaine).
     - **Premier vendredi du mois** → label "Messe du premier vendredi".
     - **Pâques** (date dynamique calculée correctement) → label "Pâques", couleurLiturgique="blanc".
     - **Vigile pascale** (samedi soir) → label "Vigile pascale".
     - **Mode `toutes`** → renvoie la plus proche parmi 5 paroisses (test croisé).
     - **Événement spécial** qui chevauche horaire régulier → spécial l'emporte.
     - **Événement annulation** → skip horaire régulier.
     - **DST printemps** : 28 mars 2026, dernière messe semaine mer. 18h, next dominicale dim. 10h → calcul correct (heure d'été activée).
     - **DST automne** : 25 oct 2026 → calcul correct.
     - **Été/hiver bascule** : si paroisse.horairesActifs="ete" → utilise horairesEte. Si on simule un override pour octobre → encore "ete" (la story 1.6 ne fait pas de bascule automatique, c'est admin).
   - **Component** `components/home/next-mass-countdown.test.tsx` (jsdom + fake timers) :
     - Initial 2h15 → affiche "dans 2h 15min", tick 1min → "dans 2h 14min".
     - Initial 4 min → tick seconde → "dans 4 min 0 s", "dans 3 min 59 s", etc.
     - Passage T0 → "Messe en cours" pendant 75 min.
     - Passage T0+75min → fetch `/api/horaires/next-mass` → nouveau `NextMassInfo` rendu.
     - `prefers-reduced-motion: reduce` → pas d'animation opacity.
     - Aria-live n'annonce qu'aux paliers (mock screen reader).
   - **API** `app/api/horaires/next-mass/route.test.ts` :
     - GET sans param → utilise default.
     - GET `?paroisse=invalid` → 422.
     - GET `?paroisse=bethleem` → 200 + structure correcte.
     - Cache headers présents.
   - **Playwright** `tests/e2e/next-mass-countdown.spec.ts` :
     - Home anonyme avec paroisse default → countdown affiché < 2 s LCP.
     - Changement paroisse via sélecteur → countdown réagit, fetch API, change.
     - axe AAA sur le bloc.

10. **AC-10 — Performance** :
    - Helper p95 ≤ **30 ms**.
    - Endpoint p95 ≤ **60 ms** (cache hit ≤ 5 ms).
    - Composant client bundle ≤ **3 kB gzip** (pas de lib externe pour le countdown — code maison Math + `Date`).
    - Aucun memory leak : tester avec Playwright qu'après 10 min sur la home, `setInterval` n'a pas multiplié les ticks (cleanup correct dans `useEffect` return).

11. **AC-11 — Documentation** :
    - `docs/architecture/horaires-messes.md` :
      - Schéma des données (références JSON validé Zod).
      - Algorithme `getNextMass` documenté + diagramme d'arbre de décision (régulier vs spécial vs annulation).
      - Liste exhaustive des fêtes/solennités détectées automatiquement + table de dates dynamiques (Pâques calculée par algorithme Computus, voir lib/liturgique).
      - Politique fuseau horaire.
      - Politique de cache endpoint.
    - ADR : « Pourquoi calcul des fêtes côté serveur et non hardcodé par paroisse ».

## Tasks / Subtasks

- [ ] **Task 1 — Helper `getNextMass`** (AC #1, #2, #6, #8)
  - [ ] 1.1 `lib/horaires/types.ts` (NextMassInfo).
  - [ ] 1.2 `lib/horaires/get-next-mass.ts`.
  - [ ] 1.3 `lib/horaires/expand-weekly-schedule.ts` (helper qui prend `horairesEte/Hiver` JSON + fenêtre → liste de Dates).
  - [ ] 1.4 `lib/liturgique/get-feast-for-date.ts` (si pas créé par story 3.3).
  - [ ] 1.5 Tests unit (11 cas).

- [ ] **Task 2 — Composant `<NextMassCountdown>`** (AC #3, #5, #7)
  - [ ] 2.1 `components/home/next-mass-countdown.tsx`.
  - [ ] 2.2 Tick logique multi-paliers.
  - [ ] 2.3 Badge "Bientôt" + CTA itinéraire iOS/Android.
  - [ ] 2.4 Aria-live palier-only.
  - [ ] 2.5 Tests jsdom fake timers (6 cas).

- [ ] **Task 3 — Endpoint API** (AC #4)
  - [ ] 3.1 `app/api/horaires/next-mass/route.ts`.
  - [ ] 3.2 Cache CDN headers.
  - [ ] 3.3 Tests API.

- [ ] **Task 4 — Integration story 7.1** (AC #3)
  - [ ] 4.1 Importer `<NextMassCountdown>` dans `<HomeHero>`.
  - [ ] 4.2 SSR initial via `getNextMass` dans `page.tsx`.

- [ ] **Task 5 — Documentation** (AC #11)
  - [ ] 5.1 `docs/architecture/horaires-messes.md`.
  - [ ] 5.2 ADR fêtes côté serveur.

- [ ] **Task 6 — Tests** (AC #9)
  - [ ] 6.1 Playwright.
  - [ ] 6.2 axe AAA.

## Dev Notes

### Pourquoi calculer Pâques côté serveur

Pâques est mobile (algorithme Computus). Hardcoder une table de dates serait fragile (oubli année, erreur de saisie). Le calcul algorithmique est rigoureusement fiable et léger (< 1 ms). Voir `lib/liturgique/easter.ts` (peut-être à créer dans cette story si story 3.3 ne l'a pas fait).

### Tick logique : pourquoi pas un `setInterval` unique ?

Un seul intervalle qui ré-évalue à chaque tick (par défaut 60s) est suffisant **côté code**, mais on veut adapter la granularité au temps restant pour économiser CPU/batterie. Pattern :

```ts
useEffect(() => {
  let timeoutId: number
  const tick = () => {
    const diff = target.getTime() - Date.now()
    setRemaining(diff)
    const nextDelay =
      diff <= 5 * 60_000 ? 1000 :
      diff <= 60 * 60_000 ? 5000 :
      60_000
    timeoutId = window.setTimeout(tick, nextDelay)
  }
  tick()
  return () => clearTimeout(timeoutId)
}, [target])
```

### Pourquoi pas `date-fns` complet ?

`date-fns-tz` ajoute ~ 10 kB. La logique de formatage est suffisante avec `Intl.DateTimeFormat` natif. Pour les calculs de jour de semaine et offset, on a besoin de **conversion timezone fiable** — `Intl` ne le fait pas trivialement. Soit on accepte `date-fns-tz` (déjà présent à vérifier), soit on encode l'offset Europe/Paris manuellement avec table DST 2026-2030 dans `lib/horaires/paris-offset.ts`. **Décider en début de story** ; si `date-fns` déjà présent dans `package.json`, l'utiliser ; sinon, créer la table manuelle pour rester ≤ 3 kB.

### Pièges à éviter

- ❌ Ne **PAS** afficher "il y a 5 min" pour les messes finies (couper le bloc, ne pas confondre).
- ❌ Ne **PAS** mettre `setInterval(fn, 1000)` toujours actif (drain batterie mobile sur la home laissée ouverte).
- ❌ Ne **PAS** déclencher du polling sur l'endpoint (1 seul fetch au T0+75min, max).
- ❌ Ne **PAS** afficher "minuit" quand il est 00:30 demain — toujours le jour de la semaine + heure complète.
- ⚠️ Détection iOS pour Apple Maps : `userAgent` via `headers()` côté serveur (next/headers) — pas `navigator.userAgent` côté client (rendrait le SSR différent).
- ⚠️ Quand `imminent` change côté client (par exemple à T-90min), re-rendre le badge **sans** déclencher un fetch — c'est calculable côté client.

### Project Structure Notes

```
lib/horaires/
  types.ts                                         (nouveau)
  get-next-mass.ts                                 (nouveau)
  expand-weekly-schedule.ts                        (nouveau)
  paris-offset.ts                                  (nouveau, si pas date-fns-tz)
lib/liturgique/
  get-feast-for-date.ts                            (nouveau si non livré par 3.3)
  easter.ts                                        (nouveau si non livré par 3.3)
components/home/
  next-mass-countdown.tsx                          (nouveau)
app/api/horaires/next-mass/route.ts                (nouveau)
docs/architecture/horaires-messes.md               (nouveau)
docs/decisions/ADR-030-fetes-cote-serveur.md       (nouveau)
tests/unit/lib/horaires/*.test.ts
tests/component/home/next-mass-countdown.test.tsx
tests/integration/api/next-mass.test.ts
tests/e2e/next-mass-countdown.spec.ts
```

### References

- [Source: collections/Paroisses.ts] — horairesEte/Hiver/Actifs.
- [Source: lib/validation/horaires.ts] — schéma Zod.
- [Source: lib/liturgique/get-current-season.ts] — saison liturgique.
- [Source: collections/Evenements.ts] — categorie + startAt.
- [Source: Story 3.3 — calendrier liturgique annuel].
- [Source: Story 4.1 — événements RRULE].
- [Source: design.md] — token --color-warning.
- [Source: CLAUDE.md — fuseau Europe/Paris, mobile-first].

### Library/Framework Requirements

- Pas de nouvelle dépendance si `date-fns-tz` déjà présent. Sinon, code maison.
- `next/headers` pour détection user-agent SSR.

### Testing Requirements

- Vitest fake timers indispensables.
- Coverage ≥ **90 %** sur `lib/horaires/*` (logique pure, doit être ironclad).
- Playwright Mobile Chrome.

## Security Requirements

- **Anti-CSRF** : endpoint en GET, idempotent.
- **Anti-IDOR** : pas de notion d'utilisateur.
- **Anti-XSS** : aucun rendu HTML utilisateur.
- **Cache poisoning** : query param validé liste blanche.
- **CSP** : aucune nouvelle source. `maps://` est un scheme externe (navigation hors page).
- **Privacy** : pas de tracking GPS de l'utilisateur ; l'itinéraire ouvre l'app native qui fera son propre consentement.

## Performance Budget

- Helper p95 ≤ **30 ms**.
- Endpoint p95 ≤ **60 ms** (cache hit ≤ 5 ms).
- Bundle client ≤ **3 kB gzip**.
- Pas de memory leak (test 10 min idle).
- Tick CPU : ≤ 0.1 % d'usage CPU continu mobile (validé via DevTools).

## Observability Requirements

- Pino logs :
  - `horaires.next_mass.computed` `{ paroisseSlug, source, label, durationMs }` (debug).
  - `horaires.next_mass.not_found` `{ paroisseSlug, windowDays: 14 }` (warn, devrait être rare).
- Plausible :
  - `Next Mass Itinerary Click` `{ paroisse }`.
- Sentry : capture toute erreur dans `expandWeeklySchedule` (donnée mal formée).

## Quality Gates (Definition of Done)

**Code & Build**
- [ ] `pnpm lint` 0 erreur
- [ ] `pnpm typecheck` 0 erreur
- [ ] `pnpm build:cf` pass

**Tests & Coverage**
- [ ] `pnpm test` 100 % vert
- [ ] Coverage ≥ **90 %** sur `lib/horaires/*`
- [ ] 11 cas unit getNextMass passent
- [ ] DST test (printemps + automne) passe
- [ ] Playwright 3 cas + axe AAA

**A11y**
- [ ] axe AAA 0 violation
- [ ] aria-live palier-only vérifié (test snapshot)
- [ ] CTA itinéraire focusable, aria-label correct

**Performance**
- [ ] Helper p95 ≤ 30 ms
- [ ] Bundle ≤ 3 kB gzip
- [ ] Pas de memory leak (Playwright probe 10 min)

**Sécurité**
- [ ] Query param validé liste blanche
- [ ] Endpoint cache CDN correct

**Architecture**
- [ ] `docs/architecture/horaires-messes.md` complet
- [ ] ADR fêtes côté serveur

**Documentation**
- [ ] PR : captures countdown >1h, ≤1h imminent, "en cours", fête spéciale
- [ ] Story : Completion Notes / File List / Change Log

## Dev Agent Record

### Agent Model Used
_À remplir par Kimi 2.6_

### Debug Log References
_À remplir_

### Completion Notes List
- [ ] Fichiers commités

### File List
**Nouveaux :** _À remplir_
**Modifiés :** _À remplir_

### Review Findings
_À remplir lors de la revue Kimi 2.6_

## Change Log
- 2026-05-12 : Story créée pour Epic 7.
