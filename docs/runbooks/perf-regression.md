# Runbook : Régression de performance

## Que faire si Lighthouse CI est rouge sur une PR

### 1. Lire le rapport

- Ouvrir l'artifact GHA `lighthouse-reports-<run_id>`
- Consulter le lien rapport temporaire (temporary-public-storage)
- Identifier l'URL et la catégorie en échec

### 2. Identifier l'audit fautif

| Échec     | Audit Lighthouse                | Action rapide                                  |
| --------- | ------------------------------- | ---------------------------------------------- |
| Perf < 90 | `largest-contentful-paint`      | Vérifier images hero (priority, sizes, format) |
| Perf < 90 | `total-blocking-time`           | Chercher long tasks > 50 ms (dynamic import ?) |
| Perf < 90 | `cumulative-layout-shift`       | Vérifier dimensions images/fonts/conteneurs    |
| Perf < 90 | `unused-javascript`             | Bundle analyzer → tree-shake / split chunks    |
| Perf < 90 | `render-blocking-resources`     | Inline critical CSS, defer non-critique        |
| A11y < 95 | `tap-targets`                   | Boutons ≥ 48×48 px, gap ≥ 8 px                 |
| BP < 95   | `errors-in-console`             | Vérifier logs d'erreur dans DevTools           |
| SEO < 95  | `meta-description` / `hreflang` | Vérifier balises meta par page                 |

### 3. Remediation patterns

**LCP élevé**

```tsx
// Ajouter priority + sizes sur l'image hero
<Image
  src="/hero.jpg"
  alt="..."
  priority
  sizes="(max-width: 640px) 100vw, 50vw"
  width={800}
  height={600}
/>
```

**TBT élevé**

```tsx
// Dynamic import pour composants lourds
import dynamic from 'next/dynamic'
const HeavyComponent = dynamic(() => import('./heavy-component'), {
  ssr: false,
  loading: () => <Skeleton />,
})
```

**CLS élevé**

```tsx
// Réserver l'espace avant le contenu
<div className="aspect-[4/3] min-h-[320px]">
  <Image src="..." fill alt="..." />
</div>
```

### 4. Ré-exécuter

```bash
pnpm build:cf
pnpm start &
pnpm dlx @lhci/cli@0.14 autorun --config=./lighthouserc.json
```

### 5. Branch protection

Le job `lighthouse-ci` doit être marqué **required** dans la branch protection (story 9.11). Si une dérogation temporaire est nécessaire :

1. Documenter la raison dans le PR
2. Mettre à jour ADR-049 avec la justification
3. Créer un ticket de suivi pour corriger

## Contact

- Lead technique : responsable des performances
- Channel `#ops` pour escalade infrastructure
