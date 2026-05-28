import Link from 'next/link'

import type { SiteSettings } from '../../lib/supabase/types'

interface SiteFooterProps {
  settings: SiteSettings | null
}

/**
 * Footer minimaliste — version paroissien.
 * Liens essentiels uniquement (légaux, accessibilité). Le footer riche
 * du repo principal (`components/footer/site-footer.tsx`) est plus complet
 * mais inclut newsletter + signin qui ne sont pas dans ce périmètre.
 */
export function SiteFooter({ settings }: SiteFooterProps) {
  const dpoContact = settings?.dpoContact ?? 'dpo@diocese-nimes.fr'
  return (
    <footer
      style={{
        padding: '32px 16px 48px',
        borderTop: '0.5px solid var(--c-divider)',
        marginTop: 32,
        color: 'var(--c-text-muted)',
        fontSize: 12.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link href="/mentions-legales" style={{ color: 'inherit' }}>
          Mentions légales
        </Link>
        <Link href="/cgu" style={{ color: 'inherit' }}>
          CGU
        </Link>
        <Link href="/politique-de-confidentialite" style={{ color: 'inherit' }}>
          Confidentialité
        </Link>
        <a href={`mailto:${dpoContact}`} style={{ color: 'inherit' }}>
          Contact DPO
        </a>
      </div>
      <div style={{ fontSize: 11.5, opacity: 0.7 }}>
        © {new Date().getFullYear()} Paroisses Nîmes Sud-Ouest — Diocèse de Nîmes
      </div>
    </footer>
  )
}
