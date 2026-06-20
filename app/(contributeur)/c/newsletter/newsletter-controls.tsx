'use client'

import { Switch, toast } from '@heroui/react'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/contributeur/confirm-dialog'
import { I } from '@/components/contributeur/icons'

interface SectionData {
  t: string
  c: string
  on: boolean
  sensitive?: boolean
}

/** Bouton d'envoi GARDÉ (B10, audit 2026-06-19) : l'envoi à tous les abonnés
 *  était déclenché sans confirmation, sans récap, sans état de chargement.
 *  Confirmation récapitulative (volume + planning) avant tout envoi. */
export function SendNewsletterButton({
  subscribers,
  elements,
  schedule,
}: {
  subscribers: number
  elements: number
  schedule: string
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true)
        }}
        style={{
          minHeight: 36,
          padding: '0 14px',
          borderRadius: 999,
          background: 'var(--c-primary)',
          color: '#ffffff',
          border: 'none',
          fontSize: 12.5,
          fontWeight: 600,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontFamily: 'inherit',
          cursor: 'pointer',
        }}
      >
        <I.send size={14} /> Envoyer
      </button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Envoyer à ${subscribers.toLocaleString('fr-FR')} abonnés ?`}
        description={
          <>
            {elements} éléments sélectionnés. Programmé pour le {schedule}. Cet envoi part à tous
            les abonnés de la newsletter et ne peut pas être rappelé.
          </>
        }
        confirmLabel="Confirmer l’envoi"
        busy={busy}
        onConfirm={() => {
          setBusy(true)
          window.setTimeout(() => {
            setBusy(false)
            setOpen(false)
            toast.success('Newsletter programmée — l’envoi réel arrive bientôt')
          }, 800)
        }}
      />
    </>
  )
}

/** Sélecteur de contenu avec Switch RÉELS (B10) : remplace les faux
 *  `<div className="toggle">` (non focusables, non accessibles, 18px). */
export function NewsletterBuilder({
  sections,
  motCureDefaultOn = true,
}: {
  sections: SectionData[]
  motCureDefaultOn?: boolean
}) {
  const [motCureOn, setMotCureOn] = useState(motCureDefaultOn)
  const [enabled, setEnabled] = useState<boolean[]>(() => sections.map((s) => s.on))

  return (
    <>
      {/* Mot du curé */}
      <div style={{ padding: '0 14px 12px' }}>
        <div className="surface-sage" style={{ padding: 12 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: 'var(--c-primary)',
                letterSpacing: 0.06,
                textTransform: 'uppercase',
              }}
            >
              Mot du curé
            </span>
            <Switch
              aria-label="Inclure le mot du curé"
              isSelected={motCureOn}
              onChange={setMotCureOn}
              size="sm"
            >
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch>
          </div>
          <div
            style={{
              fontFamily: 'var(--ff-display)',
              fontSize: 13,
              fontStyle: 'italic',
              color: 'var(--c-text)',
              lineHeight: 1.5,
              opacity: motCureOn ? 1 : 0.45,
            }}
          >
            « Chers paroissiens, la Pentecôte nous appelle à oser… »
          </div>
        </div>
      </div>

      {/* Sections */}
      <div style={{ padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {sections.map((s, i) => (
          <div
            key={s.t}
            style={{
              padding: '12px 14px',
              background: 'var(--c-surface)',
              border: '1px solid var(--c-border)',
              borderRadius: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 11,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{s.t}</div>
              <div style={{ fontSize: 11.5, color: 'var(--c-text-muted)', marginTop: 2 }}>
                {s.c}
              </div>
              {s.sensitive ? (
                <div
                  style={{
                    fontSize: 11,
                    color: 'var(--c-or-deep)',
                    marginTop: 4,
                    display: 'inline-flex',
                    gap: 3,
                    alignItems: 'center',
                  }}
                >
                  <I.lock size={11} /> Accord famille requis
                </div>
              ) : null}
            </div>
            <Switch
              aria-label={`Inclure : ${s.t}`}
              isSelected={enabled[i]}
              onChange={(v) => {
                setEnabled((prev) => prev.map((e, j) => (j === i ? v : e)))
              }}
              size="sm"
            >
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch>
          </div>
        ))}
      </div>
    </>
  )
}
