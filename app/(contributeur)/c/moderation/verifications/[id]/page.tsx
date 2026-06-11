import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { Avatar, CFrame, CTopBar, ParishChip } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { requireModerationAccess } from '@/lib/contributeur/moderation-auth'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'
import type { ParishSlug } from '@/components/contributeur/primitives'
import type { VerificationRequest } from '@/payload-types'

import { DecisionBar } from './decision-bar'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Vérification de compte' }

const PARISH_SLUG_MAP: Record<string, ParishSlug> = {
  bethleem: 'bethleem',
  'notre-dame-des-enfants': 'nde-short',
  caissargues: 'caissargues',
  'saint-pierre': 'stpierre',
  'saint-cesaire': 'stcesaire',
}

const STATUS_LABELS: Record<VerificationRequest['status'], string> = {
  en_attente: 'En attente',
  en_traitement: 'En traitement',
  accepte: 'Acceptée',
  refuse: 'Refusée',
  retire: 'Retirée par le demandeur',
}

export default async function VerificationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const { uiRole } = await requireModerationAccess(query.role)

  const requestId = Number(id)
  if (Number.isNaN(requestId)) notFound()

  const payload = await getPayload({ config })
  const request = await payload
    .findByID({
      collection: 'verification-requests',
      id: requestId,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!request) notFound()

  const demandeur = typeof request.user === 'object' ? request.user : null
  const paroisse =
    typeof request.paroisseFrequentee === 'object' ? request.paroisseFrequentee : null
  const parishChip = paroisse ? PARISH_SLUG_MAP[paroisse.slug] : undefined
  const isOpen = request.status === 'en_attente' || request.status === 'en_traitement'
  const backHref = query.role ? `/c/moderation?role=${query.role}` : '/c/moderation'

  const rows: { label: string; value: string }[] = [
    { label: 'Nom complet déclaré', value: request.nomComplet },
    ...(paroisse ? [{ label: 'Paroisse fréquentée', value: paroisse.nom }] : []),
    ...(demandeur?.email ? [{ label: 'Email', value: demandeur.email }] : []),
    { label: 'Demande envoyée', value: formatRelativeTime(request.createdAt) },
    { label: 'Statut', value: STATUS_LABELS[request.status] },
  ]

  return (
    <CFrame>
      <CTopBar
        role={uiRole}
        back={backHref}
        title="Vérification de compte"
        subtitle={STATUS_LABELS[request.status]}
      />

      <div className="c-scroll" style={{ paddingBottom: 130 }}>
        <div style={{ padding: '4px 16px 14px' }}>
          {/* Demandeur */}
          <div className="surface" style={{ padding: 18, textAlign: 'center', marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Avatar name={request.nomComplet} size={72} />
            </div>
            <div
              style={{
                fontFamily: 'var(--ff-display)',
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: '-0.02em',
                marginTop: 12,
              }}
            >
              {request.nomComplet}
            </div>
            {demandeur?.email ? (
              <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 4 }}>
                {demandeur.email}
              </div>
            ) : null}
            {parishChip ? (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
                <ParishChip slug={parishChip} small />
              </div>
            ) : null}
          </div>

          {/* Informations déclarées */}
          <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
            Informations déclarées
          </div>
          <div className="surface" style={{ padding: '0 14px', marginBottom: 14 }}>
            {rows.map((row, i) => (
              <div
                key={row.label}
                style={{
                  display: 'flex',
                  padding: '11px 0',
                  borderBottom: i < rows.length - 1 ? '1px solid var(--c-border)' : 'none',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 11, color: 'var(--c-text-muted)', flexShrink: 0 }}>
                  {row.label}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    textAlign: 'right',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Comment on me connaît */}
          {request.commentOnMeConnait ? (
            <div className="surface" style={{ padding: 14, marginBottom: 14 }}>
              <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
                Comment on me connaît à la paroisse
              </div>
              <blockquote
                style={{
                  fontSize: 13,
                  fontStyle: 'italic',
                  lineHeight: 1.5,
                  margin: 0,
                  color: 'var(--c-text)',
                }}
              >
                « {request.commentOnMeConnait} »
              </blockquote>
            </div>
          ) : null}

          {/* Motif de refus déjà posé */}
          {request.status === 'refuse' && request.motifRefus ? (
            <div className="surface-sage" style={{ padding: 12, marginBottom: 14 }}>
              <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 6 }}>
                Motif du refus
              </div>
              <p style={{ fontSize: 12, lineHeight: 1.5, margin: 0 }}>{request.motifRefus}</p>
            </div>
          ) : null}

          {!isOpen ? (
            <div
              className="surface"
              style={{
                padding: 14,
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                color: 'var(--c-text-muted)',
                fontSize: 12.5,
              }}
            >
              <I.check size={16} color="var(--c-success)" />
              Cette demande a déjà été traitée ({STATUS_LABELS[request.status].toLowerCase()}).
            </div>
          ) : null}
        </div>
      </div>

      {isOpen ? <DecisionBar requestId={request.id} backHref={backHref} /> : null}
    </CFrame>
  )
}
