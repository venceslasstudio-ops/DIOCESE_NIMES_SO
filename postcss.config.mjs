// Vitest uses Vite 5 which rejects the Tailwind 4 string-plugin syntax.
// Return an empty config during test runs; Next.js build is unaffected.
const config = process.env.VITEST ? { plugins: [] } : { plugins: ['@tailwindcss/postcss'] }

export default config
