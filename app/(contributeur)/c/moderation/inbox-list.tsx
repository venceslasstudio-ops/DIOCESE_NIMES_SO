'use client'

import { toast } from '@heroui/react'
import Link from 'next/link'
import * as React from 'react'

import { ParishChip } from '@/components/contributeur/primitives'
import { I, type IconName } from '@/components/contributeur/icons'
import type { InboxItem, InboxKind } from '@/lib/contributeur/moderation-types'
import { formatRelativeTime } from '@/lib/utils/format-relative-time'

import {
  moderateComment,
  moderateIntention,
  undoModerateComment,
  undoModerateIntention,
} from './actions'

/** Fenêtre d'annulation des actions destructives (M3). */
const UNDO_MS = 8000

const TILE: Record<InboxKind, { icon: IconName; bg: string; color: string; label: string }> = {
  signalement: {
    icon: 'flag',
    bg: 'var(--pastel-rose)',
    color: 'var(--c-warning)',
    label: 'Signalement',
  },
  commentaire: {
    icon: 'chatBubble',
    bg: 'var(--c-bg-2)',
    color: 'var(--c-secondary)',
    label: 'Commentaire',
  },
  verification: {
    icon: 'verified',
    bg: 'var(--pastel-blue)',
    color: 'var(--p-nde)',
    label: 'Compte',
  },
  intention: {
    icon: 'candle',
    bg: 'var(--pastel-amber)',
    color: 'var(--c-tertiary)',
    label: 'Intention',
  },
}

type ItemState =
  | { phase: 'idle'; error?: string }
  | { phase: 'pending'; decision: 'approve' | 'reject' }
  | { phase: 'done'; decision: 'approve' | 'reject' }

const DONE_LABELS: Record<InboxKind, Record<'approve' | 'reject', string>> = {
  intention: {
    approve: 'Intention approuvée. Elle sera visible des paroissiens.',
    reject: 'Intention refusée.',
  },
  commentaire: { approve: 'Commentaire conservé.', reject: 'Commentaire supprimé.' },
  signalement: { approve: '', reject: '' },
  verification: { approve: '', reject: '' },
}

export function InboxList({ items }: { items: InboxItem[] }) {
  const [states, setStates] = React.useState<Record<string, ItemState>>({})

  const keyOf = (it: InboxItem) => `${it.kind}-${it.id}`

  // Réinverse une action destructive : intention rejected → pending,
  // commentaire soft-delete → restauré (deleted_at=null). Restaure la carte.
  const undoAction = async (it: InboxItem, toastId: string) => {
    const key = keyOf(it)
    toast.close(toastId)
    setStates((s) => ({ ...s, [key]: { phase: 'pending', decision: 'reject' } }))
    const result =
      it.kind === 'intention'
        ? await undoModerateIntention(Number(it.id))
        : await undoModerateComment(it.id)
    if (result.ok) {
      setStates((s) => ({ ...s, [key]: { phase: 'idle' } }))
      toast.success(it.kind === 'intention' ? 'Intention rétablie' : 'Commentaire rétabli')
    } else {
      // L'annulation a échoué : l'item reste « traité », on prévient sans casser.
      setStates((s) => ({ ...s, [key]: { phase: 'done', decision: 'reject' } }))
      toast.danger(result.error ?? "L'annulation n'a pas pu être appliquée. Réessayez.")
    }
  }

  const runAction = async (it: InboxItem, decision: 'approve' | 'reject') => {
    const key = keyOf(it)
    setStates((s) => ({ ...s, [key]: { phase: 'pending', decision } }))
    const result =
      it.kind === 'intention'
        ? await moderateIntention(Number(it.id), decision)
        : await moderateComment(it.id, decision === 'approve' ? 'keep' : 'delete')
    if (result.ok) {
      setStates((s) => ({ ...s, [key]: { phase: 'done', decision } }))
      // Action destructive (refus / suppression) : toast avec annulation 8s (M3).
      if (decision === 'reject') {
        const toastId = toast.warning(DONE_LABELS[it.kind].reject, {
          timeout: UNDO_MS,
          actionProps: {
            children: 'Annuler',
            variant: 'secondary',
            onPress: () => {
              void undoAction(it, toastId)
            },
          },
        })
      } else {
        toast.success(DONE_LABELS[it.kind].approve)
      }
    } else {
      setStates((s) => ({
        ...s,
        [key]: { phase: 'idle', error: result.error ?? 'Une erreur est survenue. Réessayez.' },
      }))
      toast.danger(result.error ?? 'Une erreur est survenue. Réessayez.')
    }
  }

  return (
    <div style={{ padding: '8px 16px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
      {items.map((it) => {
        const key = keyOf(it)
        const state = states[key] ?? { phase: 'idle' }
        if (state.phase === 'done') {
          return (
            <div
              key={key}
              className="surface"
              style={{
                padding: '11px 14px',
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                color: 'var(--c-text-muted)',
                fontSize: 12,
              }}
            >
              <I.check size={14} color="var(--c-success)" />
              {DONE_LABELS[it.kind][state.decision]}
            </div>
          )
        }
        return (
          <InboxCard
            key={key}
            item={it}
            pending={state.phase === 'pending'}
            error={state.phase === 'idle' ? state.error : undefined}
            onAction={(d) => void runAction(it, d)}
          />
        )
      })}
    </div>
  )
}

function InboxCard({
  item,
  pending,
  error,
  onAction,
}: {
  item: InboxItem
  pending: boolean
  error?: string
  onAction: (decision: 'approve' | 'reject') => void
}) {
  const tile = TILE[item.kind]
  const Icon = I[tile.icon]
  const hasQuickActions = item.kind === 'intention' || item.kind === 'commentaire'

  const body = (
    <div style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
      <div className="tile-icon" style={{ background: tile.bg, color: tile.color }}>
        <Icon size={17} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 8,
            alignItems: 'baseline',
          }}
        >
          <span
            style={{
              fontSize: 9.5,
              fontWeight: 600,
              letterSpacing: 0.08,
              textTransform: 'uppercase',
              color: tile.color,
            }}
          >
            {tile.label}
          </span>
          <span style={{ fontSize: 10, color: 'var(--c-text-muted)', whiteSpace: 'nowrap' }}>
            {formatRelativeTime(item.createdAt)}
          </span>
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            marginTop: 3,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: 'var(--c-text)',
          }}
        >
          {item.title}
        </div>
        {item.excerpt ? (
          <div
            style={{
              fontSize: 11.5,
              lineHeight: 1.45,
              color: 'var(--c-text-muted)',
              marginTop: 3,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
              fontStyle: item.kind === 'intention' ? 'italic' : 'normal',
            }}
          >
            {item.kind === 'intention' || item.kind === 'commentaire'
              ? `« ${item.excerpt} »`
              : item.excerpt}
          </div>
        ) : null}
        {item.tag || item.parish || item.meta ? (
          <div
            style={{
              display: 'flex',
              gap: 6,
              alignItems: 'center',
              marginTop: 7,
              flexWrap: 'wrap',
            }}
          >
            {item.tag ? (
              <span
                className={`chip ${item.tagWarn ? 'warn' : ''}`}
                style={{ height: 20, fontSize: 9.5, padding: '0 8px', cursor: 'default' }}
              >
                {item.tag}
              </span>
            ) : null}
            {item.parish ? <ParishChip slug={item.parish} small /> : null}
            {item.meta ? (
              <span style={{ fontSize: 10.5, color: 'var(--c-text-muted)' }}>{item.meta}</span>
            ) : null}
          </div>
        ) : null}
      </div>
      {item.href ? (
        <I.chevronRight size={14} color="var(--c-text-mute2)" style={{ marginTop: 12 }} />
      ) : null}
    </div>
  )

  if (item.href && !hasQuickActions) {
    return (
      <Link
        href={item.href}
        className="surface"
        style={{
          display: 'block',
          padding: '12px 14px',
          textDecoration: 'none',
          color: 'inherit',
        }}
      >
        {body}
      </Link>
    )
  }

  return (
    <article className="surface" style={{ padding: '12px 14px' }}>
      {body}
      {hasQuickActions ? (
        <div style={{ display: 'flex', gap: 6, marginTop: 10, paddingLeft: 49 }}>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              onAction('approve')
            }}
            style={{ ...quickBtn, background: 'var(--c-primary)', color: '#fff' }}
          >
            <I.check size={13} />
            {item.kind === 'intention' ? 'Approuver' : 'Garder'}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              onAction('reject')
            }}
            style={{
              ...quickBtn,
              background: 'transparent',
              color: 'var(--c-warning)',
              border: '1px solid var(--c-border-2)',
            }}
          >
            <I.close size={13} />
            {item.kind === 'intention' ? 'Refuser' : 'Supprimer'}
          </button>
          {pending ? (
            <span
              style={{
                fontSize: 10.5,
                color: 'var(--c-text-muted)',
                alignSelf: 'center',
              }}
            >
              Envoi…
            </span>
          ) : null}
        </div>
      ) : null}
      {error ? (
        <div
          style={{
            marginTop: 8,
            paddingLeft: 49,
            fontSize: 11,
            color: 'var(--c-warning)',
            display: 'flex',
            gap: 5,
            alignItems: 'center',
          }}
        >
          <I.warning size={12} /> {error}
        </div>
      ) : null}
    </article>
  )
}

const quickBtn: React.CSSProperties = {
  height: 36,
  padding: '0 14px',
  borderRadius: 9999,
  border: '1px solid transparent',
  fontSize: 11.5,
  fontWeight: 600,
  fontFamily: 'inherit',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  cursor: 'pointer',
}
