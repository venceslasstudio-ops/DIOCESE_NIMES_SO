import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'
import path from 'path'

export default defineConfig({
  plugins: [tsconfigPaths()],
  esbuild: {
    jsx: 'automatic',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      // server-only is a Next.js RSC guard that doesn't exist in this pnpm
      // workspace (it's a Next.js peer dep loaded by the framework, not us).
      // Alias it to an empty stub so Vite can resolve the import.
      'server-only': path.resolve(__dirname, 'tests/mocks/server-only.ts'),
    },
  },
  // Tailwind 4 uses a string-based PostCSS plugin (`'@tailwindcss/postcss'`)
  // which Vite 5 rejects during initialization. Unit tests don't process CSS,
  // so we override with an empty config to skip the auto-detection.
  css: {
    postcss: { plugins: [] },
  },
  test: {
    name: 'unit',
    environment: 'jsdom',
    include: [
      'lib/**/*.test.ts',
      'lib/**/*.test.tsx',
      'components/**/*.test.tsx',
      'tests/unit/**/*.test.ts',
      'tests/unit/**/*.test.tsx',
    ],
    setupFiles: ['./tests/setup.ts'],
    globals: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      // Explicit include: only measure lib/ source files.
      // components/** threshold applies once component tests are written (story 2+).
      // Avoids false negatives from collections/, migrations/, emails/,
      // .agents/skills/**, etc. that are legitimately not unit-tested.
      include: [
        'lib/**/*.ts',
        'lib/**/*.tsx',
        'lib/seo/**/*.ts',
        'collections/VieParoisse.ts',
        'hooks/validateVieParoisse.ts',
        'collections/Annonces.ts',
        'hooks/assignAuteur.ts',
        'hooks/validateParoisseContrib.ts',
        'hooks/autoExtrait.ts',
        'hooks/autoSlug.ts',
        'hooks/filterDateExpiration.ts',
        'hooks/sanitizeTitre.ts',
        'hooks/notifyModerationWorkflow.ts',
        'hooks/notifyVieParoissePublished.ts',
        'hooks/validateStatutTransition.ts',
        'lib/audit/log-transition.ts',
        'lib/payload/access-annonces.ts',
        'lib/payload/validate-lexical.ts',
        'lib/payload/lexical-features.ts',
        'lib/vie-paroisse/format-titre.ts',
        'lib/vie-paroisse/format-date.ts',
        'lib/vie-paroisse/nom-affiche.ts',
        'lib/feuille-paroissiale/week.ts',
        'lib/feuille-paroissiale/enqueue-regeneration.ts',
        'components/vie-paroisse/vie-paroisse-card.tsx',
        'components/vie-paroisse/vie-paroisse-visibility.tsx',
        'components/vie-paroisse/vie-paroisse-toggle.tsx',
        // Story 2.6 — réactions emoji
        'components/annonces/reactions-section.tsx',
        // Story 2.7 — composants commentaires
        'components/annonces/comments-section.tsx',
        'components/annonces/comment-item.tsx',
        'components/annonces/comment-form.tsx',
        'lib/comments/types.ts',
        // Story 8.8 — indexation search
        'lib/search/mappers/*.ts',
        'lib/search/index-queue.ts',
        'hooks/search/index-after-change.ts',
        // Story 8.10 — recherche vocale
        'lib/voice-search/*.ts',
        'components/search/use-voice-search.ts',
        'components/search/voice-search-button.tsx',
        // Story 9.9 — veille obsèques
        'lib/veille-obseques/*.ts',
        'components/veille-obseques/sticky-call-button.tsx',
        'components/veille-obseques/urgent-contact-form.tsx',
      ],
      exclude: [
        'node_modules/**',
        '.next/**',
        '_bmad*/**',
        'tests/**',
        '*.test.ts',
        '*.test.tsx',
        // Infrastructure / plumbing (tested indirectly via integration / E2E)
        'lib/supabase/**',
        'lib/auth/requireAuth.ts',
        'lib/auth/supabaseStrategy.ts',
        'lib/email/**',
        'lib/analytics/**',
        'lib/push/**',
        'lib/logger.ts',
        'lib/db/**',
        'lib/env.ts',
        'lib/payload/getBranding.ts',
        'lib/payload/getLegalTexts.ts',
        'lib/payload/getParoisses.ts',
        'lib/payload/getSettings.ts',
        'lib/payload/getPayload.ts',
        'lib/payload/index.ts',
        'lib/payload/types.ts',
        'lib/pwa/**',
        'lib/navbar/usePrefetchAllTabs.ts',
        'lib/aelf/**',
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        'lib/**': { lines: 90, functions: 90, branches: 90 },
        'hooks/validateVieParoisse.ts': { lines: 90, functions: 90, branches: 90 },
        'collections/VieParoisse.ts': { lines: 85, functions: 85, branches: 85 },
        'lib/payload/access-annonces.ts': { lines: 90, functions: 90, branches: 90 },
        'lib/payload/validate-lexical.ts': { lines: 90, functions: 90, branches: 90 },
        'hooks/assignAuteur.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/validateParoisseContrib.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/autoExtrait.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/autoSlug.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/filterDateExpiration.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/sanitizeTitre.ts': { lines: 85, functions: 85, branches: 85 },
        'hooks/notifyModerationWorkflow.ts': { lines: 90, functions: 90, branches: 90 },
        'hooks/notifyVieParoissePublished.ts': { lines: 90, functions: 90, branches: 90 },
        'hooks/validateStatutTransition.ts': { lines: 90, functions: 90, branches: 90 },
        'lib/audit/log-transition.ts': { lines: 90, functions: 90, branches: 90 },
        'components/annonces/reactions-section.tsx': { lines: 85, functions: 85, branches: 85 },
        'lib/seo/**': { lines: 90, functions: 90, branches: 90 },
        'lib/search/mappers/*.ts': { lines: 88, functions: 88, branches: 88 },
        'lib/search/index-queue.ts': { lines: 88, functions: 88, branches: 88 },
        'hooks/search/index-after-change.ts': { lines: 88, functions: 88, branches: 88 },
        'lib/voice-search/*.ts': { lines: 90, functions: 90, branches: 90 },
        'components/search/use-voice-search.ts': { lines: 85, functions: 85, branches: 85 },
        'components/search/voice-search-button.tsx': { lines: 85, functions: 85, branches: 85 },
        'lib/sentry/*.ts': { lines: 90, functions: 90, branches: 90 },
        'lib/security/*.ts': { lines: 90, functions: 90, branches: 90 },
        'lib/veille-obseques/*.ts': { lines: 90, functions: 90, branches: 90 },
        'components/veille-obseques/sticky-call-button.tsx': {
          lines: 85,
          functions: 85,
          branches: 85,
        },
        // components/** threshold: 60% — activé en story 2+ avec tests composants
        // 'components/**': { lines: 60, functions: 60, branches: 60 },
      },
    },
  },
})
