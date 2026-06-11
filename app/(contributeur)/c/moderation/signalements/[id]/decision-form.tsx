'use client'

import { useRouter } from 'next/navigation'
import * as React from 'react'

import { StickyBar } from '@/components/contributeur/primitives'
import { I } from '@/components/contributeur/icons'

type DecisionAction = 'take' | 'resolve' | 'reject'

interface Decision {
  action: DecisionAction
  title: string
  sub: string
  color: string
}

export function DecisionForm({
  ticketId,
  statut,
  backHref,
}: {
  ticketId: number
  statut: 'en_attente' | 'en_traitement'
  backHref: string
}) {
  const router = useRouter()
  const [selected, setSelected] = React.useState<DecisionAction>('resolve')
  const [note, setNote] = React.useState('')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const decisions: Decision[] = [
    ...(statut === 'en_attente'
      ? [
          {
            action: 'take' as const,
            title: 'Prendre en charge',
            sub: 'Le signalement vous est assigné, vous déciderez plus tard',
            color: 'var(--c-tertiary-2)',
          },
        ]
      : []),
    {
      action: 'resolve',
      title: 'Résoudre le signalement',
      sub: "Le contenu a été traité, l'auteur du signalement sera prévenu",
      color: 'var(--c-success)',
    },
    {
      action: 'reject',
      title: 'Rejeter le signalement',
      sub: 'Aucun manquement constaté, le contenu reste en ligne',
      color: 'var(--c-warning)',
    },
  ]

  const submit = async () => {
    setPending(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/moderation/signalements/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticketId, action: selected, note: note || undefined }),
      })
      const data = (await res.json().catch(() => ({}))) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'La décision n’a pas pu être enregistrée. Réessayez.')
        setPending(false)
        return
      }
      router.push(backHref)
      router.refresh()
    } catch {
      setError('Connexion impossible. Vérifiez votre réseau et réessayez.')
      setPending(false)
    }
  }

  return (
    <>
      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="micro" style={{ color: 'var(--c-text-muted)', marginBottom: 10 }}>
          Votre décision
        </legend>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {decisions.map((d) => {
            const on = selected === d.action
            return (
              <label
                key={d.action}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  padding: '12px 14px',
                  background: 'var(--c-surface)',
                  border: on ? '1px solid var(--c-primary)' : '1px solid var(--c-border)',
                  borderRadius: 12,
                  cursor: 'pointer',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 999,
                    border: `2px solid ${on ? 'var(--c-primary)' : 'var(--c-border-2)'}`,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {on ? (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: 'var(--c-primary)',
                      }}
                    />
                  ) : null}
                </span>
                <span style={{ flex: 1 }}>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 500,
                      color: 'var(--c-text)',
                    }}
                  >
                    {d.title}
                  </span>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 10.5,
                      color: 'var(--c-text-muted)',
                      marginTop: 2,
                    }}
                  >
                    {d.sub}
                  </span>
                </span>
                <input
                  type="radio"
                  name="decision"
                  value={d.action}
                  checked={on}
                  onChange={() => {
                    setSelected(d.action)
                  }}
                  style={srOnly}
                />
              </label>
            )
          })}
        </div>
      </fieldset>

      <div style={{ marginTop: 14 }}>
        <label
          htmlFor="note-moderateur"
          style={{
            display: 'block',
            fontSize: 11.5,
            fontWeight: 600,
            color: 'var(--c-text)',
            marginBottom: 6,
          }}
        >
          Note interne
          <span style={{ fontWeight: 400, color: 'var(--c-text-muted)', marginLeft: 6 }}>
            Visible par les autres modérateurs
          </span>
        </label>
        <textarea
          id="note-moderateur"
          className="textarea"
          maxLength={1000}
          value={note}
          onChange={(e) => {
            setNote(e.target.value)
          }}
          placeholder="Ex : premier avertissement. Si récidive sous 30 jours, suspension."
          style={{ minHeight: 72 }}
        />
      </div>

      {error ? (
        <p
          role="alert"
          style={{
            margin: '10px 0 0',
            fontSize: 11.5,
            color: 'var(--c-warning)',
            display: 'flex',
            gap: 5,
            alignItems: 'center',
          }}
        >
          <I.warning size={13} /> {error}
        </p>
      ) : null}

      <StickyBar
        right={
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={pending}
            onClick={() => void submit()}
          >
            {pending ? 'Enregistrement…' : 'Confirmer la décision'}
          </button>
        }
      />
    </>
  )
}

const srOnly: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
}
