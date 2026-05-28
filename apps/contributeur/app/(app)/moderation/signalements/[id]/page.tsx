import {
  ArrowLeft,
  Ban,
  Check,
  Eye,
  Flag,
  MoreVertical,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import { StickyBar } from '@/components/shell/c-section'
import { CTopBar } from '@/components/shell/c-top-bar'

export const dynamic = 'force-dynamic'

const REPORTS = [
  { n: 'Marie L.', r: "Diffamation envers l'Église", t: 'il y a 42 min' },
  { n: 'Sébastien R.', r: 'Propos hostiles, contenu inapproprié', t: 'il y a 1 h 12' },
]

const DECISIONS = [
  {
    icon: <Check size={16} />,
    t: 'Garder le commentaire',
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
    t: 'Supprimer le commentaire',
    s: 'Définitivement — conservé en audit',
    c: 'var(--c-warning)',
  },
]

export default function SignalementDetailPage() {
  return (
    <>
      <CTopBar
        back
        title="Signalement"
        subtitle="2 sur 9 · Priorité haute"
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

      <main className="contrib-scroll" style={{ paddingBottom: 130 }}>
        <div style={{ padding: '0 16px 14px' }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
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
              <Flag size={11} /> URGENT · 2 signalements
            </span>
            <span className="chip outline">diffamation</span>
          </div>

          <div className="surface" style={{ padding: 14, marginBottom: 12 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Commentaire signalé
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
              « C&apos;est une honte de demander de l&apos;argent à des gens qui n&apos;en ont pas.
              L&apos;Église ferait mieux de [...] et arrêter de mentir à ses fidèles. »
            </div>
            <div
              style={{
                marginTop: 10,
                fontSize: 11,
                color: 'var(--c-text-muted)',
              }}
            >
              Sur :{' '}
              <strong style={{ color: 'var(--c-text)' }}>
                Campagne de Carême — Aide aux migrants
              </strong>{' '}
              · NDE
            </div>
          </div>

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
            <Avatar name="François Penot" size={40} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>François Penot</div>
              <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>
                Paroissien depuis 2024 · 2 anciens signalements · St-Pierre
              </div>
            </div>
            <span
              className="chip outline"
              style={{
                background: 'var(--c-warning-bg)',
                color: 'var(--c-warning)',
                borderColor: 'transparent',
                fontSize: 9.5,
              }}
            >
              Récidiviste
            </span>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 8 }}>
              Signalements reçus
            </div>
            <div className="surface" style={{ padding: '0 14px' }}>
              {REPORTS.map((s, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    gap: 10,
                    padding: '11px 0',
                    borderBottom: i === 0 ? '1px solid var(--c-border)' : 'none',
                    alignItems: 'center',
                  }}
                >
                  <Avatar name={s.n} size={28} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{s.n}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{s.r}</div>
                  </div>
                  <span style={{ fontSize: 10, color: 'var(--c-text-mute2)' }}>{s.t}</span>
                </div>
              ))}
            </div>
          </div>

          <div
            className="surface-cream"
            style={{
              padding: 12,
              display: 'flex',
              gap: 10,
              marginBottom: 16,
            }}
          >
            <Sparkles size={14} color="var(--c-or)" />
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 3 }}>
                Suggestion IA · pré-modération
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--c-text-muted)',
                  lineHeight: 1.45,
                }}
              >
                Probabilité diffamation : <strong>78%</strong>. Vocabulaire hostile détecté.{' '}
                <strong>Suppression + avertissement</strong> recommandés.
              </div>
            </div>
          </div>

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
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: a.c,
                      }}
                    />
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
                  <div
                    style={{
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                    }}
                  >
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
                placeholder="Ex : Premier avertissement après 2 modérations souples. Si récidive sous 30 j → suspension."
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
