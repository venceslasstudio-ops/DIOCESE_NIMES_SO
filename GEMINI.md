# Project Context: Paroisse Nîmes Sud-Ouest (DIOCESE_NIMES_SO_PLATEFORME)

## Project Overview

This project is a Progressive Web App (PWA) community platform for the 5 Catholic parishes of the Nîmes Sud-Ouest group (Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire). It serves as a modern community portal with a built-in CMS for local contributors (priests and volunteers).

### Architecture & Tech Stack

- **Framework:** Next.js 15 (App Router) with strict TypeScript. Server Components by default.
- **CMS:** Payload CMS v3, embedded directly into the Next.js app (accessible at `/admin`).
- **Database & Auth:** Supabase **online only** (PostgreSQL 17, region `eu-west-3`). **No local Postgres instance**.
  - Use Session Pooler (`aws-1-eu-west-3.pooler.supabase.com:5432`) for dev/migrations.
  - Use Transaction Pooler (port 6543) for Cloudflare serverless.
  - Supabase Auth uses new key formats: `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`.
- **Hosting:** Cloudflare Pages (using `@cloudflare/next-on-pages` with Cloudflare Workers for API routes).
- **Styling:** Tailwind CSS v4 + shadcn/ui.
- **Key UI/UX:** Mobile-first PWA, featuring a persistent Liquid Glass WebGL Navbar (with CSS fallback `backdrop-filter: blur()`) implemented at the root layout. **CRITICAL:** Navbar must NEVER re-render.
- **Multi-tenant Data Model:** Single database with multi-parish isolation handled via Payload CMS Access Control (many-to-many relationship with `paroisses`).

## Building and Running

**Important:** This project strictly uses `pnpm` (>= v9) and Node.js (>= v20). `npm` and `yarn` are blocked by engine-strict.

### Prerequisites & Setup

1. Copy the environment variables: `cp .env.example .env.local` and populate it (Requires Supabase and Payload secrets).
2. Install dependencies: `pnpm install`
3. Run database migrations: `pnpm payload:migrate`
4. Seed initial data (super-admin & parishes): `pnpm seed && pnpm seed:paroisses`
5. Start the development server: `pnpm dev` (App runs on `http://localhost:3000`)

### Key Commands

- `pnpm dev` - Start local development server.
- `pnpm build` - Standard Next.js build.
- `pnpm build:cf` - Build for Cloudflare Pages (Next-on-Pages).
- `pnpm test`, `pnpm test:e2e` - Run Vitest / Playwright tests.
- `pnpm lint`, `pnpm format`, `pnpm typecheck` - Code quality tools.
- `pnpm payload:generate:types`, `pnpm supabase:types` - Regenerate TypeScript types.

## Development Conventions & Guidelines

### General & Git

- **Réponds TOUJOURS en français à l'utilisateur**
- **Package Manager:** Always use `pnpm`.
- **Git Commits:** Conventional commits (`feat:`, `fix:`, `chore:`). Branches: `feat/xxx`, `fix/xxx`.
- **Git Signature:** NEVER co-sign GitHub pushes. Only the `venceslas studio` account should sign.

### Code & Types

- **TypeScript:** Strict mode. No `any` (use `unknown` and type guards). Prefer `satisfies` over `as`.
- **Naming:** Kebab-case for files (`parish-selector.tsx`) and routes. PascalCase for React components, Collections (singular, e.g., `Annonces`). camelCase for variables/functions.
- **React Components:** Functional components only. Max 200 lines per file (split them up). No business logic in components (extract to `lib/` or `hooks/`).

### Styling & Design System (Aura)

- **Framework:** Tailwind CSS (v4) with collocated styles in JSX.
- **Colors:** Primary/Accent: `#7A9E7E`, Background: `#181C19`, Surface/Neutral: `#E1E5DF`, Text-Secondary: `#2C3B31`. Dark mode via `dark:` class.
- **Typography:** `Playfair Display` for headlines, `Geist` for body.
- **Layout & Spacing:** 4px base rhythm (gaps: 8px, 12px, 16px, 24px).
- **Shapes & Depth:** 2px corner radius. Elevated surface style. Iconography uses "Solar" sets (Linear treatment).
- **WebGL:** Full-bleed background is a dot-matrix particle field (custom shader) with a slow breathing pulse.
- **Accessibility:** WCAG AAA. Min contrast 7:1 (text). Support `prefers-reduced-motion`.
- **Performance:** Target Lighthouse 90+ on mobile. No bare spinners (use skeleton screens). Lazy load images.

### Database & CMS (Payload)

- **Postgres:** ALL DB operations target the remote Supabase DB. Do NOT alter Postgres schema directly via SQL.
- **Migrations:** Change Payload collections (`collections/`), run `pnpm payload:migrate:create`, commit, then `pnpm payload:migrate`.
- **Access Control:** Defined per collection (not globally).
- **Hooks:** Placed in `hooks/` (e.g., WordPress sync, PDF generation, push notifications).
- **Env Vars:** Validated by Zod in `lib/env.ts`. Never use `process.env.*` directly; use `getEnv()`.

### Domain Logic & Features

- **5 Parishes:** Bethléem, Notre-Dame des Enfants, Caissargues, Saint-Pierre, Saint-Césaire. Content can belong to multiple.
- **User Roles:** `super-admin`, `pretre`, `contributeur`, `moderateur`, `utilisateur-verifie`, `utilisateur`.
- **AELF API:** Fetches daily readings/saints (cached 24h).
- **Integrations:** Synchronizes events with nimes-catholique.fr (WordPress) via Payload hook.
- **CMS Audience:** Backend is for non-technical volunteers; keep custom CMS UI highly intuitive.
