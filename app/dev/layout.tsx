import { notFound } from 'next/navigation'

/**
 * Layout du route group `/dev/*` — entièrement isolé du layout frontend.
 *
 * Comme `/dev` est à la racine de `app/` (pas dans `(frontend)` /
 * `(payload)` / `(canvas)`), Next.js exige que ce layout fournisse
 * lui-même `<html>` + `<body>`. Sans ça, le runtime crashe à l'init
 * avec « Missing <html> and <body> tags in the root layout », ce qui
 * bloque les boutons (l'overlay d'erreur dev intercepte tous les clics).
 */
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === 'production') {
    notFound()
  }
  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: '100dvh',
          background: '#f8faf5',
          color: '#1b221c',
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
          WebkitFontSmoothing: 'antialiased',
        }}
      >
        {children}
      </body>
    </html>
  )
}
