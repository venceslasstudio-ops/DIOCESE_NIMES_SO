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
      '.next/**',
      'out/**',
      '.vercel/**',
      'build/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      '_bmad/**',
      '_bmad-output/**',
      '.claude/**',
      '.agents/**',
      'next-env.d.ts',
      'public/sw.js',
      'app/sw.ts',
      'payload-types.ts',
      // Cloudflare Worker autonome (story 1.13) — runtime Workers, lint dédié via crons/tsconfig.json.
      'crons/**',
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
    },
  },
]

export default eslintConfig
