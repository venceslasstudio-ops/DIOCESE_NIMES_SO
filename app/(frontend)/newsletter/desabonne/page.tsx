import type { Metadata } from 'next'
import Link from 'next/link'
import { ResultPageTemplate } from '@/components/newsletter/result-page-template'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Désabonnement confirmé — Paroisse Nîmes Sud-Ouest',
  robots: { index: false },
}

function MailOffIcon() {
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
      <path d="M3 5h18v14H3z" opacity="0.5" />
      <path d="m3 7 9 7 9-7" opacity="0.5" />
      <path d="m4 4 16 16" strokeWidth="2" />
    </svg>
  )
}

export default function DesabonnePage() {
  return (
    <ResultPageTemplate
      tone="neutral"
      icon={<MailOffIcon />}
      title="Désabonnement confirmé"
      body="Vous ne recevrez plus le digest. Vous pouvez vous réinscrire à tout moment si vous changez d'avis."
    >
      <Link href="/" className="btn btn-primary" style={{ paddingInline: 28 }}>
        Retour à l&apos;accueil
      </Link>
      <Link
        href="/newsletter"
        style={{
          fontSize: 13,
          color: 'var(--c-text-muted)',
          textDecoration: 'underline',
          textUnderlineOffset: 3,
        }}
      >
        Se réinscrire à la newsletter
      </Link>
    </ResultPageTemplate>
  )
}
