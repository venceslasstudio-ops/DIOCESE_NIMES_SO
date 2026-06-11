import { type Metadata } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import Link from 'next/link'

import { getPayload } from 'payload'
import config from '@payload-config'

import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { getSetting } from '@/lib/payload/getSettings'
import { canActivate } from '@/lib/qr/can-activate'
import { anonymizeIp } from '@/lib/qr/anti-fraud'
import { checkKVRateLimit } from '@/lib/rate-limit/kv'
import { logger } from '@/lib/logger'
import sanitizeHtml from 'sanitize-html'
import { paroisseColor } from '../../../lib/paroisses/colors'

export const dynamic = 'force-dynamic'

interface QrPageProps {
  params: Promise<{ code: string }>
}

export function generateMetadata(_props: QrPageProps): Metadata {
  return {
    title: 'Invitation — Paroisse Nîmes Sud-Ouest',
    robots: { index: false, follow: false },
    other: { 'x-robots-tag': 'noindex' },
  }
}

export default async function QrScanPage({ params }: QrPageProps) {
  const { code } = await params

  // 1. Toggle global
  const settings = await getSetting().catch(() => null)
  if (!settings?.qrInvitationsEnabled) {
    return (
      <main
        role="main"
        className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center"
      >
        <h1 className="font-display text-2xl font-semibold">Invitations désactivées</h1>
        <p className="text-muted-foreground mt-4">
          Les invitations QR ne sont pas actuellement disponibles.
        </p>
      </main>
    )
  }

  // 2. Rate-limit scan (10/10min/IP)
  const hdrs = await headers()
  const ip =
    hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() ?? hdrs.get('x-real-ip') ?? '127.0.0.1'
  const rateLimit = await checkKVRateLimit(`qr_scan_${ip}`, 10, 600)
  if (!rateLimit.allowed) {
    return (
      <main
        role="main"
        className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center"
      >
        <h1 className="font-display text-2xl font-semibold">Trop de scans</h1>
        <p className="text-muted-foreground mt-4">
          Veuillez patienter quelques minutes avant de réessayer.
        </p>
      </main>
    )
  }

  // 3. Fetch QR
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'invitation-qr-codes',
    where: { code: { equals: code } },
    limit: 1,
    depth: 2,
    overrideAccess: true,
  })
  const qr = docs[0]

  const activationCheck = canActivate(
    qr
      ? {
          code: qr.code,
          validFrom: qr.validFrom,
          validUntil: qr.validUntil,
          maxUses: qr.maxUses ?? 100,
          usedCount: qr.usedCount ?? 0,
          revoked: qr.revoked,
        }
      : null,
  )

  // Log scan (même sans activation)
  logger.info(
    {
      op: 'qr.scanned',
      code: '***masked***',
      ipAnon: anonymizeIp(ip),
      hasUser: !!(await getCurrentUser()),
    },
    'qr.scanned',
  )

  if (!activationCheck.ok) {
    if (activationCheck.status === 404) notFound()
    return (
      <main
        role="main"
        className="mx-auto flex max-w-lg flex-col items-center px-6 py-16 text-center"
      >
        <h1 className="font-display text-2xl font-semibold">{activationCheck.reason}</h1>
        <p className="text-muted-foreground mt-4">
          {activationCheck.status === 410
            ? "Ce lien d'invitation a expiré ou a été révoqué."
            : "Ce lien n'est pas encore actif. Revenez plus tard."}
        </p>
        <Link
          href="/"
          className="bg-primary text-primary-foreground mt-8 inline-flex h-12 items-center justify-center rounded-xl px-6 text-lg font-medium"
        >
          Retour à l&apos;accueil
        </Link>
      </main>
    )
  }

  if (!qr) return notFound()

  const paroisse =
    qr.paroisse && typeof qr.paroisse === 'object'
      ? (qr.paroisse as { nom?: string; couleur?: string; slug?: string })
      : null

  const paroisseNom = paroisse?.nom ?? 'votre paroisse'
  const paroisseCouleur = paroisseColor(paroisse?.slug) ?? 'var(--c-secondary)'
  const user = await getCurrentUser()

  return (
    <main
      role="main"
      className="mx-auto flex max-w-lg flex-col items-center px-6 py-12 text-center"
    >
      {/* Saint patron optionnel — placeholder, story 6.2 */}
      {qr.patronSaintSlug ? (
        <div className="mb-6 text-6xl" aria-hidden="true">
          🙏
        </div>
      ) : null}

      <h1
        className="font-display text-3xl font-semibold tracking-tight"
        style={{ color: paroisseCouleur }}
      >
        Bienvenue à {paroisseNom} !
      </h1>

      {qr.welcomeMessage ? (
        <div
          className="text-foreground mt-4 text-lg leading-relaxed"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(qr.welcomeMessage, {
              allowedTags: ['b', 'i', 'em', 'strong', 'br', 'p', 'a'],
              allowedAttributes: { a: ['href', 'rel', 'target'] },
              transformTags: {
                a: (_tagName, attribs) => ({
                  tagName: 'a',
                  attribs: {
                    href: attribs.href ?? '',
                    rel: 'noopener noreferrer',
                    target: '_blank',
                  },
                }),
              },
            }),
          }}
        />
      ) : null}

      <div className="border-border bg-card mt-8 w-full rounded-2xl border p-6 text-left shadow-sm">
        {user ? (
          <>
            <p className="text-lg font-medium">Bonjour {user.nom} !</p>
            <p className="text-muted-foreground mt-2">
              Active ta vérification en 1 clic pour rejoindre la communauté en ligne.
            </p>
            <Link
              href={`/i/${encodeURIComponent(code)}/activer`}
              className="bg-primary text-primary-foreground mt-6 inline-flex h-14 w-full items-center justify-center rounded-xl px-6 text-lg font-semibold"
              style={{ minHeight: '56px' }}
            >
              Activer ma vérification
            </Link>
          </>
        ) : (
          <>
            <p className="text-lg font-medium">Rejoins la communauté en ligne</p>
            <p className="text-muted-foreground mt-2">
              Crée ton compte ou connecte-toi pour devenir membre vérifié de {paroisseNom}.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link
                href={`/connexion?next=/i/${encodeURIComponent(code)}/activer`}
                className="bg-primary text-primary-foreground inline-flex h-14 items-center justify-center rounded-xl px-6 text-lg font-semibold"
                style={{ minHeight: '56px' }}
              >
                Se connecter
              </Link>
              <Link
                href={`/connexion?next=/i/${encodeURIComponent(code)}/activer`}
                className="border-border bg-background text-foreground inline-flex h-14 items-center justify-center rounded-xl border px-6 text-lg font-medium"
                style={{ minHeight: '56px' }}
              >
                Créer un compte
              </Link>
            </div>
          </>
        )}
      </div>

      <p className="text-muted-foreground mt-6 text-sm">
        Événement : {qr.label}
        {qr.validUntil ? (
          <span> · Valide jusqu&apos;au {new Date(qr.validUntil).toLocaleDateString('fr-FR')}</span>
        ) : null}
      </p>
    </main>
  )
}
