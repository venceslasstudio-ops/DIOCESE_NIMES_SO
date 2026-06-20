import Link from 'next/link'

import { FooterUrgenceBlock } from './footer-urgence-block'

const LEGAL_LINKS = [
  { href: '/mentions-legales', label: 'Mentions légales' },
  { href: '/cgu', label: 'CGU' },
  { href: '/politique-de-confidentialite', label: 'Politique de confidentialité' },
  { href: '/dpo', label: 'DPO' },
] as const

export function SiteFooter() {
  return (
    <footer
      className="mt-6 border-t border-[var(--color-border)] bg-[var(--color-surface)] pt-10"
      style={{ paddingBottom: 'calc(96px + env(safe-area-inset-bottom))' }}
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-7 px-4 text-center">
        {/* Urgence obsèques — bloc chaleureux mis en avant */}
        <div className="w-full max-w-xl">
          <FooterUrgenceBlock />
        </div>

        {/* Liens légaux */}
        <nav
          aria-label="Liens légaux"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-[var(--c-text-secondary)]"
        >
          {LEGAL_LINKS.map((l, i) => (
            <span key={l.href} className="inline-flex items-center gap-4">
              <Link
                href={l.href}
                className="underline-offset-2 hover:text-[var(--c-text)] hover:underline"
              >
                {l.label}
              </Link>
              {i < LEGAL_LINKS.length - 1 ? (
                <span aria-hidden="true" className="text-[var(--c-text-faint)]">
                  ·
                </span>
              ) : null}
            </span>
          ))}
        </nav>

        {/* Méta — séparé, plus discret */}
        <div className="flex w-full flex-col items-center gap-2 border-t border-[var(--c-divider)] pt-6 text-xs text-[var(--c-text-muted)]">
          <p className="font-medium text-[var(--c-text-secondary)]">
            Paroisses Nîmes Sud-Ouest ·{' '}
            <Link
              href="https://nimes.catholique.fr"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:underline"
            >
              Diocèse de Nîmes
            </Link>
          </p>
          <p className="max-w-md leading-relaxed">
            Analytics sans cookie (Plausible, données anonymisées hébergées en UE).{' '}
            <Link
              href="/politique-de-confidentialite#cookies"
              className="underline-offset-2 hover:underline"
            >
              En savoir plus
            </Link>
          </p>
          <p className="text-[var(--c-text-faint)]">Application PWA · mises à jour automatiques</p>
        </div>
      </div>
    </footer>
  )
}
