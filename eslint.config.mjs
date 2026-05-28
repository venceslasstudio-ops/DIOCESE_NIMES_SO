import { dirname } from 'path'
import { fileURLToPath } from 'url'
import { FlatCompat } from '@eslint/eslintrc'
import tseslint from '@typescript-eslint/eslint-plugin'
import tsParser from '@typescript-eslint/parser'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import tailwindcss from 'eslint-plugin-tailwindcss'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const compat = new FlatCompat({
  baseDirectory: __dirname,
})

const typeCheckedConfigs = compat
  .config({
    extends: [
      'plugin:@typescript-eslint/strict-type-checked',
      'plugin:@typescript-eslint/stylistic-type-checked',
    ],
  })
  .map((config) => ({ ...config, files: ['**/*.{ts,tsx}'] }))

const eslintConfig = [
  {
    ignores: [
      'node_modules/**',
      '**/node_modules/**',
      '.next/**',
      '**/.next/**',
      'out/**',
      '.vercel/**',
      'build/**',
      '.open-next/**',
      '**/.open-next/**',
      '.wrangler/**',
      '**/.wrangler/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '_bmad/**',
      '_bmad-output/**',
      '.claude/**',
      '.agents/**',
      'next-env.d.ts',
      '**/next-env.d.ts',
      'public/sw.js',
      'app/sw.ts',
      'payload-types.ts',
      // Cloudflare Worker autonome (story 1.13) — runtime Workers, lint dédié via crons/tsconfig.json.
      'crons/**',
      // App paroissien (apps/paroissien) — projet Next.js séparé avec sa propre config TS,
      // lint indépendant via `pnpm --filter @nso/paroissien typecheck`. À réactiver quand
      // on extraira un eslint.config par app.
      'apps/**',
    ],
  },

  ...compat.extends('next/core-web-vitals', 'next/typescript'),

  ...compat.extends('plugin:jsx-a11y/recommended'),

  ...typeCheckedConfigs,

  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint,
      'jsx-a11y': jsxA11y,
      tailwindcss,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      // Autorise number/boolean/null/undefined dans `${...}` — pattern courant
      // pour les libellés "Il y a N j", "X items", logs structurés, etc.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true, allowBoolean: true, allowNullish: true },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'react/jsx-no-leaked-render': ['error', { validStrategies: ['ternary'] }],
      // jsx-a11y strict AAA rules
      'jsx-a11y/anchor-is-valid': 'error',
      'jsx-a11y/alt-text': 'error',
      'jsx-a11y/label-has-associated-control': 'error',
      'jsx-a11y/no-autofocus': 'error',
      'jsx-a11y/click-events-have-key-events': 'error',
      'jsx-a11y/no-noninteractive-element-interactions': 'error',
      'jsx-a11y/heading-has-content': 'error',
      'jsx-a11y/aria-props': 'error',
      'jsx-a11y/role-has-required-aria-props': 'error',
      'jsx-a11y/role-supports-aria-props': 'error',
      'jsx-a11y/no-redundant-roles': 'error',
    },
  },

  // React PDF files — @ts-nocheck requis à cause des conflits de types JSX entre React 19 et @react-pdf/renderer
  {
    files: ['lib/feuille-paroissiale/**/*.{ts,tsx}', 'hooks/feuille/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
    },
  },

  // Scripts CLI / batch tooling — relax rules that are unavoidable avec YAML,
  // CSV, payload dynamiques, scripts d'ops/seed/audit. Le code n'embarque pas
  // de runtime utilisateur, l'enveloppe Zod côté lib/env.ts couvre déjà
  // l'essentiel des invariants critiques.
  {
    files: ['scripts/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-base-to-string': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },

  // Design canvas — port pixel-perfect d'un livrable Claude Design (HTML/JSX
  // prototype). Le canvas est noindex, vit dans son propre groupe (canvas)
  // sans interaction utilisateur réelle (boutons décoratifs, labels stylés,
  // <img> pour les logos de marque). On relâche les règles qui sont
  // structurellement incompatibles avec une reproduction visuelle 1:1 du design.
  {
    files: ['app/(canvas)/**/*.{ts,tsx}'],
    rules: {
      'react/no-unescaped-entities': 'off',
      'jsx-a11y/label-has-associated-control': 'off',
      'jsx-a11y/anchor-is-valid': 'off',
      'jsx-a11y/heading-has-content': 'off',
      'jsx-a11y/click-events-have-key-events': 'off',
      'jsx-a11y/no-noninteractive-element-interactions': 'off',
      'jsx-a11y/alt-text': 'off',
      '@next/next/no-img-element': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
      '@typescript-eslint/consistent-type-imports': 'off',
      '@typescript-eslint/array-type': 'off',
      'react/jsx-no-leaked-render': 'off',
    },
  },

  // Test files — relax rules that are unavoidable with mock objects and test helpers
  {
    files: ['tests/**/*.{ts,tsx}', '**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/consistent-type-imports': 'off',
      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
      '@typescript-eslint/await-thenable': 'off',
      '@typescript-eslint/restrict-plus-operands': 'off',
      '@typescript-eslint/unbound-method': 'off',
      '@typescript-eslint/no-redundant-type-constituents': 'off',
    },
  },
]

export default eslintConfig
