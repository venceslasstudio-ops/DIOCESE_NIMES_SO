import Link from 'next/link'

export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center text-sm text-[var(--color-text-primary)]/60">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/mentions-legales"
            className="underline-offset-2 hover:text-[var(--color-text-primary)] hover:underline"
          >
            Mentions légales
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/politique-de-confidentialite"
            className="underline-offset-2 hover:text-[var(--color-text-primary)] hover:underline"
          >
            Politique de confidentialité
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/dpo"
            className="underline-offset-2 hover:text-[var(--color-text-primary)] hover:underline"
          >
            DPO
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="https://nimes.catholique.fr"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-[var(--color-text-primary)] hover:underline"
          >
            Diocèse de Nîmes
          </Link>
        </div>
        <p>Paroisses Nîmes Sud-Ouest — Diocèse de Nîmes</p>
        <p className="text-xs">Version PWA · Mises à jour automatiques</p>
      </div>
    </footer>
  )
}
