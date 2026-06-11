import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'

import { Avatar, CFrame, CTopBar, StatusChip } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'
import { requireModerationAccess } from '@/lib/contributeur/moderation-auth'
import { MOTIF_LABELS, TICKET_STATUT_LABELS } from '@/lib/contributeur/moderation-data'
import { createAdminClient } from '@/lib/supabase/server'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'
import type { ModerationTicket } from '@/payload-types'

import { DecisionForm } from './decision-form'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Signalement' }

interface TargetInfo {
  excerpt: string | null
  context: string | null
  missing: boolean
}

async function loadTarget(ticket: ModerationTicket): Promise<TargetInfo> {
  if (ticket.type === 'commentaire') {
    const supabase = createAdminClient()
    const { data } = await supabase
      .from('annonce_commentaires')
      .select('id, contenu, user_id, deleted_at')
      .eq('id', ticket.targetId)
      .maybeSingle()
    const row = data as {
      contenu: string
      user_id: string | null
      deleted_at: string | null
    } | null
    if (!row) return { excerpt: null, context: null, missing: true }
    let authorName: string | null = null
    if (row.user_id) {
      const { data: profile } = await supabase
        .from('public_profiles')
        .select('nom')
        .eq('user_id', row.user_id)
        .maybeSingle()
      const profileRow: { nom: string | null } | null = profile
      authorName = profileRow?.nom ?? null
    }
    return {
      excerpt: row.contenu,
      context:
        [authorName ? `Par ${authorName}` : null, row.deleted_at ? 'Déjà supprimé' : null]
          .filter(Boolean)
          .join(' · ') || null,
      missing: false,
    }
  }

  const payload = await getPayload({ config })
  const annonceId = Number(ticket.targetId)
  if (Number.isNaN(annonceId)) return { excerpt: null, context: null, missing: true }
  const annonce = await payload
    .findByID({ collection: 'annonces', id: annonceId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!annonce) return { excerpt: null, context: null, missing: true }
  const doc = annonce as { titre?: string | null }
  return { excerpt: doc.titre ?? null, context: `Annonce #${annonceId}`, missing: false }
}

export default async function SignalementDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ role?: string }>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const { uiRole } = await requireModerationAccess(query.role)

  const ticketId = Number(id)
  if (Number.isNaN(ticketId)) notFound()

  const payload = await getPayload({ config })
  const ticket = await payload
    .findByID({ collection: 'moderation-tickets', id: ticketId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!ticket) notFound()

  const target = await loadTarget(ticket)
  const reporter = typeof ticket.signalePar === 'object' ? ticket.signalePar : null
  const isOpen = ticket.statut === 'en_attente' || ticket.statut === 'en_traitement'
  const backHref = query.role ? `/c/moderation?role=${query.role}` : '/c/moderation'

  return (
    <CFrame>
      <CTopBar
        role={uiRole}
        back={backHref}
        title={ticket.type === 'commentaire' ? 'Commentaire signalé' : 'Annonce signalée'}
        subtitle={`Motif : ${MOTIF_LABELS[ticket.motif]} · ${TICKET_STATUT_LABELS[ticket.statut]}`}
      />

      <div className="c-scroll" style={{ paddingBottom: 130 }}>
        <div style={{ padding: '4px 16px 14px' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
            <span className="chip warn" style={{ cursor: 'default' }}>
              <I.flag size={11} /> {MOTIF_LABELS[ticket.motif]}
            </span>
            <StatusChip
              status={
                ticket.statut === 'resolu'
                  ? 'published'
                  : ticket.statut === 'rejete'
                    ? 'rejected'
                    : 'pending'
              }
            />
          </div>

          {/* Contenu signalé */}
          <div className="surface" style={{ padding: 14, marginBottom: 12 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              {ticket.type === 'commentaire' ? 'Commentaire signalé' : 'Annonce signalée'}
            </div>
            {target.missing ? (
              <p style={{ fontSize: 12.5, color: 'var(--c-text-muted)', margin: 0 }}>
                Le contenu n&apos;est plus disponible. Il a peut-être déjà été supprimé.
              </p>
            ) : (
              <blockquote
                style={{
                  padding: 12,
                  background: 'var(--c-warning-bg)',
                  borderRadius: 10,
                  fontSize: 13,
                  lineHeight: 1.5,
                  fontStyle: 'italic',
                  color: 'var(--c-text)',
                  margin: 0,
                }}
              >
                « {target.excerpt} »
              </blockquote>
            )}
            {target.context ? (
              <div style={{ marginTop: 10, fontSize: 11, color: 'var(--c-text-muted)' }}>
                {target.context}
              </div>
            ) : null}
          </div>

          {/* Signaleur */}
          <div className="surface" style={{ padding: 14, marginBottom: 12 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 10 }}>
              Signalement reçu
            </div>
            <div style={{ display: 'flex', gap: 11, alignItems: 'center' }}>
              <Avatar name={reporter?.nom ?? 'Utilisateur'} size={36} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>
                  {reporter?.nom ?? 'Utilisateur'}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                  {formatRelativeTime(ticket.createdAt)}
                </div>
              </div>
            </div>
            {ticket.details ? (
              <p
                style={{
                  fontSize: 12,
                  lineHeight: 1.5,
                  color: 'var(--c-text)',
                  margin: '10px 0 0',
                }}
              >
                {ticket.details}
              </p>
            ) : null}
          </div>

          {/* Note modérateur existante */}
          {ticket.noteModerateur ? (
            <div className="surface-sage" style={{ padding: 12, marginBottom: 12 }}>
              <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 6 }}>
                Note modérateur
              </div>
              <p style={{ fontSize: 12, lineHeight: 1.5, margin: 0 }}>{ticket.noteModerateur}</p>
            </div>
          ) : null}

          {isOpen ? (
            <DecisionForm
              ticketId={ticket.id}
              statut={ticket.statut === 'en_attente' ? 'en_attente' : 'en_traitement'}
              backHref={backHref}
            />
          ) : (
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
              Ce signalement a déjà été {ticket.statut === 'resolu' ? 'résolu' : 'rejeté'}.
            </div>
          )}
        </div>
      </div>
    </CFrame>
  )
}
