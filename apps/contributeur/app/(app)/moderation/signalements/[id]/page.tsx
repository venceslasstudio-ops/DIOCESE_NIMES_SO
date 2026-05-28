import { notFound } from 'next/navigation'
import { ArrowLeft, Ban, Check, Eye, Flag, MoreVertical, Trash2, TriangleAlert } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'
import { getSignalements } from '@/lib/data/get-moderation'
import { formatTimeCompactFr } from '@/lib/utils/format-date'

export const dynamic = 'force-dynamic'

const DECISIONS = [
  {
    icon: <Check size={16} />,
    t: 'Garder le contenu',
    s: "Pas d'action — auteurs notifiés",
    c: 'var(--c-text-muted)',
  },
  {
    icon: <Eye size={16} />,
    t: 'Masquer pour les paroissiens',
    s: "Reste visible pour l'auteur",
    c: 'var(--c-tertiary-2)',
  },
  {
    icon: <TriangleAlert size={16} />,
    t: "Avertir l'auteur",
    s: 'Email + note dans son dossier',
    c: 'var(--c-or)',
    on: true,
  },
  {
    icon: <Ban size={16} />,
    t: 'Suspendre 7 jours',
    s: 'Le compte ne pourra plus commenter',
    c: 'var(--c-warning)',
  },
  {
    icon: <Trash2 size={16} />,
    t: 'Supprimer le contenu',
    s: 'Définitivement — conservé en audit',
    c: 'var(--c-warning)',
  },
]

export default async function SignalementDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const numericId = parseInt(id, 10)
  if (Number.isNaN(numericId)) notFound()
  const all = await getSignalements({ limit: 50 })
  const signalement = all.find((s) => s.id === numericId)
  if (!signalement) notFound()

  const sameTarget = all.filter(
    (s) => s.targetId === signalement.targetId && s.id !== signalement.id,
  )
  const queueIndex = all.findIndex((s) => s.id === signalement.id) + 1

  return (
    <>
      <CTopBar
        back
        title="Signalement"
        subtitle={`${String(queueIndex)} sur ${String(all.length)}`}
        action={
          <button
            aria-label="Plus"
            style={{
              width: 36,
              height: 36,
              borderRadius: 12,
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--c-primary)',
            }}
          >
            <MoreVertical size={16} />
          </button>
        }
      />

      <main className="contrib-scroll has-sticky">
        <div style={{ padding: '0 16px 14px' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            {sameTarget.length > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 9px',
                  borderRadius: 9999,
                  background: 'var(--c-warning-bg)',
                  color: 'var(--c-warning)',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: 0.04,
                }}
              >
                <Flag size={11} /> URGENT · {sameTarget.length + 1} signalements
              </span>
            )}
            {signalement.motif && (
              <span className="chip outline">{signalement.motif.replace(/_/g, ' ')}</span>
            )}
          </div>

          <div className="surface" style={{ padding: 14, marginBottom: 12 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              {signalement.type === 'commentaire' ? 'Commentaire signalé' : 'Annonce signalée'}
            </div>
            <div
              style={{
                padding: 12,
                background: 'var(--c-warning-bg)',
                borderRadius: 10,
                fontSize: 13,
                lineHeight: 1.5,
                fontStyle: 'italic',
                color: 'var(--c-text)',
                borderLeft: '3px solid var(--c-warning)',
              }}
            >
              {signalement.details ??
                `Signalement #${String(signalement.id)} — contenu cible #${signalement.targetId ?? '?'}`}
            </div>
          </div>

          {signalement.signalePar && (
            <div
              style={{
                display: 'flex',
                gap: 11,
                alignItems: 'center',
                padding: '12px 14px',
                background: 'var(--c-surface)',
                border: '1px solid var(--c-border)',
                borderRadius: 12,
                marginBottom: 12,
              }}
            >
              <Avatar name={signalement.signalePar.nom} size={40} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{signalement.signalePar.nom}</div>
                <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                  Signalé {formatTimeCompactFr(signalement.createdAt)}
                </div>
              </div>
            </div>
          )}

          {sameTarget.length > 0 && (
            <div style={{ marginBottom: 10 }}>
              <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
                Autres signalements de ce contenu
              </div>
              <div className="surface" style={{ padding: '0 14px' }}>
                {sameTarget.map((s, i) => (
                  <div
                    key={s.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      padding: '11px 0',
                      borderBottom:
                        i < sameTarget.length - 1 ? '1px solid var(--c-border)' : 'none',
                      alignItems: 'center',
                    }}
                  >
                    <Avatar name={s.signalePar?.nom ?? '?'} size={28} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500 }}>
                        {s.signalePar?.nom ?? 'Anonyme'}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                        {s.motif?.replace(/_/g, ' ') ?? 'autre'} — {s.details?.slice(0, 60) ?? ''}
                      </div>
                    </div>
                    <span style={{ fontSize: 10, color: 'var(--c-text-mute2)' }}>
                      {formatTimeCompactFr(s.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 10 }}>
            Votre décision
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DECISIONS.map((a, i) => (
              <label
                key={i}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: '12px 14px',
                  background: a.on
                    ? `color-mix(in srgb, ${a.c} 10%, transparent)`
                    : 'var(--c-surface)',
                  border: a.on ? `1px solid ${a.c}` : '1px solid var(--c-border)',
                  borderRadius: 12,
                }}
              >
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    border: `2px solid ${a.on ? a.c : 'var(--c-border-2)'}`,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {a.on && (
                    <div style={{ width: 8, height: 8, borderRadius: 999, background: a.c }} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: a.on ? a.c : 'var(--c-text)',
                    }}
                  >
                    {a.t}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                    {a.s}
                  </div>
                </div>
                <span style={{ color: a.c }}>{a.icon}</span>
              </label>
            ))}
          </div>

          <div style={{ marginTop: 14 }}>
            <Field label="Note interne" hint="Visible par les autres modérateurs">
              <textarea
                className="textarea"
                placeholder="Ex : Premier avertissement après 2 modérations souples."
                style={{ minHeight: 72 }}
              />
            </Field>
          </div>
        </div>
      </main>

      <StickyBar
        left={
          <button className="btn btn-ghost" style={{ padding: '0 14px' }}>
            <ArrowLeft size={14} /> Suivant
          </button>
        }
        right={
          <button className="btn btn-primary" style={{ flex: 1 }}>
            Confirmer la décision →
          </button>
        }
        center=" "
      />
    </>
  )
}
