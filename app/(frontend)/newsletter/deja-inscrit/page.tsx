import type { Metadata } from 'next'
import Link from 'next/link'
import { ResultPageTemplate } from '@/components/newsletter/result-page-template'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Déjà inscrit — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

function CheckIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <polyline points="8.5 12.5 11 15 15.5 9.5" />
    </svg>
  )
}

export default function DejaInscritPage() {
  return (
    <ResultPageTemplate
      tone="sage"
      icon={<CheckIcon />}
      title="Vous êtes déjà inscrit"
      body="Vous recevez déjà le digest hebdomadaire. La prochaine édition arrive mercredi soir."
    >
      <Link href="/" className="btn btn-primary" style={{ paddingInline: 28 }}>
        Retour à l&apos;accueil
      </Link>
    </ResultPageTemplate>
  )
}
