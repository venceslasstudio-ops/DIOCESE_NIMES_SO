# ADR-037 — Pourquoi pas de messagerie privée directe sur le profil public

## Contexte

La story 7.9 implémente des profils publics pour prêtres et équipe pastorale (`/equipe/[slug]`). Une question naturelle était : pourquoi ne pas ajouter un bouton « Écrire à [prénom] » qui ouvrirait directement la messagerie privée (story 4.10) ?

## Décision

**Le profil public ne devient PAS un endpoint de messagerie privée.**
Le contact se fait uniquement via la paroisse (email/tel de la paroisse), jamais directement vers l'individu.

## Justification

1. **Opt-in et anti-spam** — Un profil public est indexable et visible par tous. Rendre l'adresse email personnelle cliquable multiplierait instantanément le spam, le phishing et le harcèlement. La messagerie privée existante (story 4.10) requiert un compte vérifié et un premier contact depuis l'utilisateur, ce qui est un garde-fou suffisant.

2. **RGPD / minimisation des données** — Exposer un email personnel sur une page publique viole le principe de minimisation. Même si l'utilisateur « consent », le risque de fuite involontaire ( scraping, cache moteur de recherche) est trop élevé.

3. **Rôle pastoral et paroisse comme intermédiaire** — Dans le contexte diocésain, la paroisse est l'entité légale et pastorale de référence. Un prêtre ou un responsable EAP est contacté _via_ sa paroisse, pas en tant qu'individu isolé. Cela préserve aussi la continuité pastorale si le prêtre est muté.

4. **Modération et traçabilité** — Les emails envoyés à une adresse paroissiale peuvent être journalisés et traités par l'équipe pastorale. Un email direct vers un individu échappe à tout processus de modération ou d'escalade.

## Conséquences

- Le CTA sur le profil public est toujours un `mailto:` vers l'email de la paroisse (jamais `email` de `Utilisateurs`).
- La messagerie privée (story 4.10) reste le canal pour les communications nominatives entre paroissiens vérifiés, mais elle est accessible via un autre chemin (centre de messagerie), pas via le profil public.
- Si un jour on souhaite un « formulaire de contact anonyme » vers un prêtre, il faudrait une nouvelle story dédiée avec rate-limiting, modération, et stockage côté serveur (pas d'email direct).

## Références

- Story 4.10 — Messagerie privée
- Story 7.9 — Profils publics
- `docs/architecture/equipe-profile.md`
