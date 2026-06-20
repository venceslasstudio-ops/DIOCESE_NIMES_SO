export const meta = {
  name: 'audit-visuel-paroisse',
  description:
    'Audit visuel exhaustif des espaces paroissien + contributeur (screenshots + source), findings structurés',
  phases: [
    { title: 'Audit', detail: 'un agent par cluster de fonctionnalités, lecture des PNG + source' },
  ],
}

const SHOTS = '/tmp/audit'

const DESIGN_CONTEXT = `
## Contexte produit (Paroisse Nîmes Sud-Ouest)
PWA communautaire mobile-first pour 5 paroisses catholiques. Hébergée sur Vercel, EN LIGNE.
Personas: (a) Paroissien 50-80 ans, lit le matin à bras tendu, parfois lunettes, peu tech;
(b) Jeune 15-35 ans, attend une app moderne native, rejette le "site institutionnel pâle";
(c) Prêtre, éditorial quotidien depuis mobile; (d) Secrétaire bénévole non-tech qui publie sans formation;
(e) Visiteur extérieur non-pratiquant, première impression cruciale (cherche un horaire de messe).
North star esthétique: "Prie en chemin" — lumineux, chaleureux, accueillant, palette vive mais maîtrisée, layout qui respire.
Anti-références (à NE PAS imiter): site paroissial WordPress 2010 (typo pâle, bleu marine, carrousel); SaaS froid type Linear (noir/violet, mono, glassmorphism déco); institutionnel diocésain poussiéreux (beige/bordeaux, grille rigide, dense sans hiérarchie).

## Design system en place (Ollio "direction A", DESIGN.md)
- Surfaces: fond BLANC #FFFFFF, neutres zinc (#FAFAFA/#F4F4F5/#E4E4E7/#D4D4D8), bordure #E4E4E7, hairline #F0F0F1.
- Encre: texte #18181B, secondary #3F3F46, muted #52525B, faint #71717A (large only). Cible WCAG AAA (7:1).
- Action: encre profonde #0B1220 (boutons, états actifs, focus, pilule active dock). PAS de couleur liturgique sur les boutons.
- 5 paroisses = couleurs identité (dot/badge/bordure uniquement, jamais fond de page): Bethléem #6F4607, NDE #33567F, Caissargues #7E3F63, St-Pierre #93312F, St-Césaire #355740.
- Aurora = gradient signature CSS (bleu→jaune→orange→rose, fondu blanc). Carte arrondie sur hero accueil, plein écran sur /connexion. 1 max par écran. Texte encre uniquement sur zones claires.
- Typo: pile système (-apple-system/SF Pro), + accent serif italique Instrument Serif pour 1-3 mots d'un display. Display clamp 40-88px hero, 56/40/28 ailleurs, letter-spacing -0.04em plancher. Body 17-18px/28.
- Radius famille {12, 9999}. Icônes Lucide stroke 2, 20/24.
- Chrome: top bar glass blanche translucide (blur 18, logo cercle, dropdown paroisse, nav desktop) + DOCK flottant pilule mobile (détaché du bas, blur, pilule active encre). "Alertes" = nom de la destination notifications.
- Contributeur /c: HeroUI v3 (@heroui/react) thémé sous .c-app pour feedback/overlays/champs/nav; composants "maison" pour identité métier (StatusChip, ParishChip, KpiTile, CNavbar dock+FAB, CTopBar).
- Dark mode: EN PAUSE (light forcé).

## Mandat de cette refonte (demande utilisateur)
"Énormément de HeroUI" + inspiration apps iOS PREMIUM (raffinement, profondeur, micro-interactions, hiérarchie, hospitalité tactile). Améliorer ERGONOMIE, CRÉATIVITÉ, INTERFACE. Viser un niveau "app native premium", pas "site web de paroisse".

## Règles impeccable (bans — à signaler si présents)
gradient text; side-stripe border (border-left/right colorée >1px); glassmorphism décoratif par défaut; eyebrow tracké en majuscules sur CHAQUE section; numéros de section 01/02/03 par réflexe; ghost-card (border 1px + box-shadow ≥16px blur ensemble); over-rounding (cartes >16px radius); cartes identiques répétées à l'infini (icône+titre+texte); spinner brut au lieu de skeleton; absence d'empty state / error state; texte qui déborde; em-dash; copy marketing (transform/seamless/empower...). Registre PRODUIT: familiarité gagnée, vocabulaire de composants cohérent, l'outil disparaît dans la tâche. Touch targets ≥44px. Zone du pouce pour actions primaires (mobile).
`

const SCHEMA = {
  type: 'object',
  required: ['cluster', 'screens', 'clusterThemes', 'creativeDirection', 'heroUIPlan'],
  properties: {
    cluster: { type: 'string' },
    screens: {
      type: 'array',
      items: {
        type: 'object',
        required: ['screen', 'slopScore', 'verdict', 'worksWell', 'issues'],
        properties: {
          screen: { type: 'string' },
          slopScore: {
            type: 'integer',
            description:
              '0=indiscernable d une app premium native, 3=ressemble a un site de paroisse generique/dated/AI',
          },
          verdict: { type: 'string', description: '1-2 phrases d impression generale du screen' },
          worksWell: { type: 'array', items: { type: 'string' } },
          issues: {
            type: 'array',
            items: {
              type: 'object',
              required: ['severity', 'title', 'why', 'fix'],
              properties: {
                severity: { type: 'string', enum: ['P0', 'P1', 'P2', 'P3'] },
                title: { type: 'string' },
                why: { type: 'string', description: 'impact utilisateur/persona concret' },
                fix: {
                  type: 'string',
                  description:
                    'correctif concret, nommer composant HeroUI ou pattern iOS si pertinent',
                },
              },
            },
          },
          heroUIOpportunity: {
            type: 'string',
            description: 'composant(s) HeroUI v3 qui amelioreraient cet ecran, ou "n/a"',
          },
          iosPremiumIdea: {
            type: 'string',
            description: 'une idee creative concrete inspiree d une app iOS premium pour cet ecran',
          },
        },
      },
    },
    clusterThemes: {
      type: 'array',
      items: { type: 'string' },
      description: 'patterns systemiques recurrents dans ce cluster',
    },
    creativeDirection: {
      type: 'string',
      description: 'la plus grande opportunite creative/ergonomique du cluster, 3-5 phrases',
    },
    heroUIPlan: { type: 'string', description: 'strategie d adoption HeroUI pour ce cluster' },
  },
}

const CLUSTERS = [
  {
    key: 'p-chrome-accueil',
    title: 'Paroissien · Accueil + chrome (top bar, dock, sélecteur paroisse)',
    shots: ['p-home-m', 'p-home-d'],
    source:
      'components/chrome/, components/home/, app/(frontend)/(accueil)/page.tsx, lib/parish-context, et la section chrome (.topbar/.tabbar/.parish-*) dans app/globals.css',
    focus:
      "L'écran le plus important: le geste quotidien (horaire de messe, lecture du jour, prochaine annonce). Hospitalité 75↔22 ans. La chrome (top bar glass + dock flottant) vue partout.",
  },
  {
    key: 'p-prier',
    title: 'Paroissien · Prier (hub, homélies, intentions)',
    shots: ['p-prier-hub-m', 'p-prier-hub-d', 'p-homelies-liste-m', 'p-intentions-m'],
    source: 'app/(frontend)/prier/, components/prier/',
    focus:
      'Lectures du jour (AELF) + saint du jour, lecture longue confortable (18px/1.75, 65ch), homélies, intentions de prière (formulaire).',
  },
  {
    key: 'p-communaute',
    title: 'Paroissien · Communauté (hub, calendrier, groupes, bénévolat, annonces)',
    shots: [
      'p-communaute-hub-m',
      'p-communaute-hub-d',
      'p-calendrier-m',
      'p-calendrier-d',
      'p-groupes-m',
      'p-benevolat-m',
      'p-annonces-liste-m',
      'p-annonces-liste-d',
      'p-annonce-publier-m',
    ],
    source:
      'app/(frontend)/communaute/, app/(frontend)/annonces/, components/communaute/, components/calendar/, components/feed/, components/annonces/',
    focus:
      'Découverte de la vie communautaire: filtrage par paroisse, calendrier, annuaire groupes, missions bénévolat, feed annonces + publication.',
  },
  {
    key: 'p-info-paroisses',
    title: 'Paroissien · Paroisses + Équipe + Vie paroisse + Démarches + Veille obsèques',
    shots: [
      'p-paroisses-liste-m',
      'p-paroisse-detail-m',
      'p-paroisse-detail-d',
      'p-equipe-m',
      'p-vie-paroisse-m',
      'p-demarches-m',
      'p-veille-obseques-m',
    ],
    source:
      'app/(frontend)/paroisses/, equipe/, vie-paroisse/, demarches/, veille-obseques/ et composants associés',
    focus:
      'Pages institutionnelles/informationnelles: ancrage territorial des 5 paroisses (piège institutionnel poussiéreux à éviter), horaires, équipe, décès/mariages/baptêmes, démarches sacramentelles.',
  },
  {
    key: 'p-entree-conversion',
    title: 'Paroissien · Dons + Newsletter + Recherche + Connexion + Onboarding',
    shots: [
      'p-dons-m',
      'p-dons-d',
      'p-newsletter-m',
      'p-recherche-m',
      'p-connexion-m',
      'p-connexion-d',
      'p-onboarding-m',
      'p-mentions-m',
    ],
    source: 'app/(frontend)/dons/, newsletter/, recherche/, connexion/, onboarding/ et composants',
    focus:
      'Surfaces de conversion/entrée: don (confiance, première impression visiteur), inscription newsletter, recherche, connexion (aurora plein écran), onboarding PWA premier lancement.',
  },
  {
    key: 'p-compte-perso',
    title: 'Paroissien · Compte (paramètres, notifications, messagerie)',
    shots: [
      'p-parametres-m',
      'p-parametres-d',
      'p-param-profil-m',
      'p-param-apparence-m',
      'p-param-notifs-m',
      'p-param-confid-m',
      'p-param-compte-m',
      'p-notifications-m',
      'p-messagerie-m',
    ],
    source:
      'app/(frontend)/parametres/, notifications/, messagerie/, components/parametres/, profile/, appearance/, notifications/, messagerie/',
    focus:
      'Espace authentifié personnel: hub paramètres + sous-pages (profil, apparence avec taille texte, notifs, confidentialité, compte), centre de notifications groupées, messagerie privée.',
  },
  {
    key: 'c-chrome-dashboard',
    title: 'Contributeur · Dashboard + Publier + chrome (CNavbar dock+FAB, CTopBar)',
    shots: ['c-dashboard-m', 'c-dashboard-d', 'c-publier-m', 'c-publier-d', 'c-plus-m'],
    source:
      'app/(contributeur)/c/layout.tsx, app/(contributeur)/c/page.tsx, app/(contributeur)/c/publier/, components/contributeur/ (dashboard-bits, primitives, CNavbar/CTopBar), app/(contributeur)/c/tokens.css',
    focus:
      'Espace contributeur (HeroUI v3 déjà adopté). Dashboard KPI, composer "Publier" 4 destinations, dock + FAB. Personas prêtre/secrétaire non-tech depuis mobile. Doit publier sans formation.',
  },
  {
    key: 'c-creation',
    title: 'Contributeur · Création de contenu (annonce, événement, vie-paroisse, feuille)',
    shots: [
      'c-annonce-nouvelle-m',
      'c-annonce-nouvelle-d',
      'c-evenement-nouveau-m',
      'c-evenement-nouveau-d',
      'c-vie-paroisse-nouveau-m',
      'c-feuille-m',
    ],
    source:
      'app/(contributeur)/c/annonces/nouvelle/, evenements/nouveau/, vie-paroisse/nouveau/, feuille/, components/contributeur/ (date-picker, primitives, StickyBar)',
    focus:
      'Formulaires de création (HeroUI TextField/TextArea/Select/Switch + DatePicker maison + chips). Prévention d erreur, autosave/draft, feedback toast, zone pouce. Secrétaire non-tech.',
  },
  {
    key: 'c-gestion',
    title:
      'Contributeur · Listes de gestion (annonces, événements, missions, homélies, intentions, groupes, vie-paroisse)',
    shots: [
      'c-annonces-m',
      'c-annonces-d',
      'c-evenements-m',
      'c-evenements-liste-m',
      'c-missions-m',
      'c-homelies-m',
      'c-intentions-m',
      'c-groupes-m',
      'c-vie-paroisse-m',
    ],
    source:
      'app/(contributeur)/c/ (annonces, evenements, missions, homelies, intentions, groupes, vie-paroisse), components/contributeur/, components/moderation/',
    focus:
      'Listes/tableaux de gestion: statut draft→publish (StatusChip), filtres paroisse, actions par ligne, états vides, skeletons. Efficacité (persona prêtre éditorial).',
  },
  {
    key: 'c-moderation',
    title: 'Contributeur · Modération + Alertes + Contenu + Notifications',
    shots: [
      'c-moderation-m',
      'c-moderation-d',
      'c-moderation-audit-m',
      'c-moderation-suspendus-m',
      'c-alertes-m',
      'c-contenu-m',
      'c-notifications-m',
    ],
    source:
      'app/(contributeur)/c/moderation/, alertes/, contenu/, notifications/, components/moderation/',
    focus:
      'Modération (validation comptes/commentaires, signalements, suspensions, audit), décisions irréversibles (AlertDialog) + undo. Centre d alertes/notifications contributeur.',
  },
  {
    key: 'c-compte',
    title: 'Contributeur · Équipe + Profil + Paramètres + Newsletter + Connexion',
    shots: ['c-equipe-m', 'c-profil-m', 'c-parametres-m', 'c-newsletter-m', 'c-connexion-m'],
    source:
      'app/(contributeur)/c/ (equipe, profil, parametres, newsletter, connexion), components/contributeur/connexion-form',
    focus:
      'Espace compte contributeur: gestion équipe/rôles, profil, paramètres, envoi newsletter Resend, connexion contributeur.',
  },
]

const results = await parallel(
  CLUSTERS.map((c) => () => {
    const shotList = c.shots.map((s) => `- ${SHOTS}/${s}.png`).join('\n')
    const prompt = `Tu es directeur·rice artistique + ingénieur·e UX senior, spécialiste des apps iOS premium et de HeroUI. Tu réalises l'audit visuel EXHAUSTIF d'un cluster d'une PWA paroissiale en production.

cwd: /Users/samy/Développement/DIOCESE_NIMES_SO_PLATEFORME

${DESIGN_CONTEXT}

## Ton cluster: ${c.title}
Enjeu: ${c.focus}

## Captures d'écran à OUVRIR et examiner pixel par pixel (Read chaque PNG — ce sont de vraies captures de l'app en cours d'exécution; suffixe -m = mobile 390px, -d = desktop 1440px):
${shotList}

## Source à inspecter (Glob/Grep/Read pour juger l'ergonomie, l'interaction, les états, l'a11y — pas seulement le visuel):
${c.source}

## Méthode
1. Read CHAQUE capture. Note ce que tu VOIS réellement (hiérarchie, densité, contraste, espacements, alignements, typo, couleur, profondeur, cohérence, états vides, débordements).
2. Inspecte la source pour: états (default/hover/focus/active/disabled/loading/error/empty), prévention d'erreur, feedback, touch targets, zone du pouce, cohérence du vocabulaire de composants, opportunités HeroUI non saisies.
3. Pour chaque écran: slopScore (0 premium natif ↔ 3 site de paroisse générique), verdict, ce qui marche, issues (severity P0-P3 + why persona-concret + fix concret), opportunité HeroUI, idée créative inspirée d'une app iOS premium.
4. Sois SPÉCIFIQUE et HONNÊTE. Nomme l'élément exact ("le bouton Don", pas "certains éléments"). Pas de flagornerie. Si c'est déjà bon, dis-le et baisse le slopScore.
5. Termine par: patterns systémiques du cluster, la plus grande opportunité créative/ergonomique, et la stratégie d'adoption HeroUI.

Renvoie UNIQUEMENT l'objet structuré.`
    return agent(prompt, { label: c.key, phase: 'Audit', schema: SCHEMA, effort: 'high' })
  }),
)

return results.filter(Boolean)
