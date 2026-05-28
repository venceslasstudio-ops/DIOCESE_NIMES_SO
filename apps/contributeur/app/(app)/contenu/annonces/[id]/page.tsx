import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  Archive,
  Calendar,
  Check,
  Eye,
  ImageIcon,
  Megaphone,
  RefreshCw,
  Send,
  Share2,
  X,
} from 'lucide-react'
import { StatusChip } from '@/components/ui/status-chip'
import { CTopBar } from '@/components/shell/c-top-bar'
import { LexicalContent } from '@/components/lexical/lexical-content'
import { getAnnonceById } from '@/lib/data/get-annonces'
import { getCurrentUser } from '@/lib/auth/get-current-user'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

import {
  archiveAnnonceAction,
  publishAnnonceAction,
  rejectAnnonceAction,
  submitAnnonceForReviewAction,
} from './actions'

export const dynamic = 'force-dynamic'

const NAV_ACTIONS = [
  {
    icon: <Eye size={17} />,
    t: "Voir l'aperçu paroissien",
    s: 'Tel que les paroissiens le voient',
  },
  { icon: <Share2 size={17} />, t: 'Partager', s: "Lien direct vers l'annonce" },
  { icon: <ImageIcon size={17} />, t: 'Modifier', s: 'Édition complète' },
  { icon: <Calendar size={17} />, t: 'Reprogrammer', s: 'Date / heure de diffusion' },
  { icon: <RefreshCw size={17} />, t: 'Dupliquer', s: 'Créer une copie modifiable' },
]

export default async function AnnonceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const { id } = await params
  const sp = await searchParams
  const numericId = parseInt(id, 10)
  if (Number.isNaN(numericId)) notFound()
  const [annonce, user] = await Promise.all([getAnnonceById(numericId), getCurrentUser()])
  if (!annonce) notFound()

  const isAdmin = user?.role === 'super' || user?.role === 'pretre'
  const isModerateur = user?.role === 'moderateur'
  const isOwner = !!annonce.auteurId && annonce.auteurId === user?.payloadId

  const canPublish = isAdmin || isModerateur
  const canReject = isAdmin || isModerateur
  const canArchive = canPublish || isOwner
  const canSubmitReview = isOwner && annonce.statut === 'draft'

  const errorParam = typeof sp.error === 'string' ? sp.error : null

  return (
    <>
      <CTopBar back title="Annonces" subtitle={annonce.titre} />

      <main className="contrib-scroll" style={{ paddingBottom: 110 }}>
        <div
          style={{
            padding: '10px 14px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {errorParam && (
            <div
              className="surface"
              style={{
                padding: 12,
                borderLeft: '3px solid var(--c-warning)',
                background: 'var(--c-warning-bg)',
                fontSize: 12,
                color: 'var(--c-warning)',
              }}
              role="alert"
            >
              {errorParam}
            </div>
          )}

          <div
            className="surface"
            style={{
              padding: 12,
              border: '1px solid var(--c-primary)',
              boxShadow: '0 8px 24px rgba(28,50,45,0.18)',
            }}
          >
            <div style={{ display: 'flex', gap: 10 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 10,
                  background: annonce.photoUrl
                    ? `center / cover no-repeat url(${annonce.photoUrl})`
                    : `color-mix(in srgb, ${annonce.paroisseCouleur} 14%, transparent)`,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {!annonce.photoUrl && <Megaphone size={20} color={annonce.paroisseCouleur} />}
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 4,
                  }}
                >
                  <StatusChip status={annonce.statut} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{annonce.titre}</div>
                <div style={{ fontSize: 10, color: 'var(--c-text-muted)', marginTop: 3 }}>
                  {annonce.auteurNom} · {annonce.paroisseNom} ·{' '}
                  {formatTimeCompactFr(annonce.publishedAt ?? annonce.updatedAt)}
                </div>
              </div>
            </div>
            {annonce.extrait && (
              <div
                style={{
                  marginTop: 10,
                  fontSize: 12,
                  color: 'var(--c-text-muted)',
                  fontStyle: 'italic',
                }}
              >
                {annonce.extrait}
              </div>
            )}
          </div>

          <div className="surface" style={{ padding: 16, fontSize: 13.5, lineHeight: 1.55 }}>
            <LexicalContent data={annonce.contenu} />
            {!annonce.contenu && (
              <span style={{ color: 'var(--c-text-muted)' }}>
                Aucun contenu à afficher pour le moment.
              </span>
            )}
          </div>

          {annonce.lienExterne && (
            <a
              href={annonce.lienExterne}
              target="_blank"
              rel="noopener noreferrer"
              className="surface"
              style={{
                padding: 12,
                fontSize: 12,
                color: 'var(--c-primary)',
                textDecoration: 'underline',
              }}
            >
              Lien externe : {annonce.lienExterne}
            </a>
          )}

          {/* Workflow actions (publication / refus / archive) */}
          {(canPublish || canReject || canArchive || canSubmitReview) && (
            <div className="surface" style={{ padding: 0, overflow: 'hidden' }}>
              <div
                className="micro"
                style={{ padding: '12px 14px 6px', color: 'var(--c-text-muted)' }}
              >
                Workflow
              </div>

              {canPublish && annonce.statut !== 'published' && (
                <form action={publishAnnonceAction}>
                  <input type="hidden" name="id" value={annonce.id} />
                  <button
                    type="submit"
                    className="action-row"
                    style={actionRowStyle('var(--c-primary)')}
                  >
                    <Check size={17} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500 }}>Publier</div>
                      <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                        Mise en ligne immédiate
                      </div>
                    </div>
                  </button>
                </form>
              )}

              {canSubmitReview && (
                <form action={submitAnnonceForReviewAction}>
                  <input type="hidden" name="id" value={annonce.id} />
                  <button
                    type="submit"
                    className="action-row"
                    style={actionRowStyle('var(--c-primary)')}
                  >
                    <Send size={17} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500 }}>Envoyer en modération</div>
                      <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                        Demande la validation d&apos;un prêtre
                      </div>
                    </div>
                  </button>
                </form>
              )}

              {canReject && (annonce.statut === 'pending' || annonce.statut === 'scheduled') && (
                <form action={rejectAnnonceAction}>
                  <input type="hidden" name="id" value={annonce.id} />
                  <button
                    type="submit"
                    className="action-row"
                    style={actionRowStyle('var(--c-warning)')}
                  >
                    <X size={17} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500 }}>Refuser</div>
                      <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                        Renvoyer en brouillon
                      </div>
                    </div>
                  </button>
                </form>
              )}

              {canArchive && annonce.statut !== 'archived' && (
                <form action={archiveAnnonceAction}>
                  <input type="hidden" name="id" value={annonce.id} />
                  <button
                    type="submit"
                    className="action-row"
                    style={{
                      ...actionRowStyle('var(--c-warning)'),
                      borderTop: '1px solid var(--c-border)',
                    }}
                  >
                    <Archive size={17} />
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <div style={{ fontSize: 13.5, fontWeight: 500 }}>Dé-publier · archiver</div>
                      <div style={{ fontSize: 10.5, opacity: 0.7 }}>
                        L&apos;annonce ne sera plus visible
                      </div>
                    </div>
                  </button>
                </form>
              )}
            </div>
          )}

          <div
            className="surface"
            style={{
              padding: 0,
              overflow: 'hidden',
            }}
          >
            <div
              className="micro"
              style={{ padding: '12px 14px 6px', color: 'var(--c-text-muted)' }}
            >
              Actions
            </div>
            {NAV_ACTIONS.map((a, i) => (
              <div
                key={i}
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  borderTop: '1px solid var(--c-border)',
                }}
              >
                <span style={{ color: 'var(--c-primary)' }}>{a.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 500 }}>{a.t}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{a.s}</div>
                </div>
              </div>
            ))}
          </div>

          <Link
            href="/contenu/annonces"
            className="btn btn-secondary btn-block"
            style={{
              height: 44,
              background: 'var(--c-bg-2)',
              border: 'none',
              textDecoration: 'none',
              marginTop: 8,
            }}
          >
            ← Retour à la liste
          </Link>
        </div>
      </main>
    </>
  )
}

function actionRowStyle(color: string): React.CSSProperties {
  return {
    width: '100%',
    padding: '12px 14px',
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    background: 'transparent',
    border: 'none',
    color,
    cursor: 'pointer',
    fontFamily: 'inherit',
  }
}
