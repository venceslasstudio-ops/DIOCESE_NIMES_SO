import type { Metadata } from 'next'
import Link from 'next/link'
import { ResultPageTemplate } from '@/components/newsletter/result-page-template'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Inscription confirmée — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

function MailIcon() {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m3 7 9 7 9-7" />
    </svg>
  )
}

export default function ConfirmationReussiePage() {
  return (
    <ResultPageTemplate
      tone="primary"
      icon={<MailIcon />}
      title="Inscription confirmée"
      body="Vous recevrez le digest hebdomadaire chaque mercredi soir."
    >
      <Link href="/" className="btn btn-primary" style={{ paddingInline: 28 }}>
        Retour à l&apos;accueil
      </Link>
    </ResultPageTemplate>
  )
}
