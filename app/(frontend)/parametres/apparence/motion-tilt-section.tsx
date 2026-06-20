'use client'

import { useEffect, useState } from 'react'

import {
  getTiltPermission,
  isTiltAvailable,
  requestTiltPermission,
  setTiltPermission,
  tiltRequiresPermission,
  type TiltPermission,
} from '@/components/navbar/liquid-glass/motion-prefs'

function CanvasSwitch({
  on,
  disabled,
  onChange,
  ariaLabel,
}: {
  on: boolean
  disabled?: boolean
  onChange: () => void
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onChange}
      style={{
        width: 40,
        height: 24,
        borderRadius: 9999,
        background: on ? 'var(--c-secondary)' : 'var(--c-neutral-200)',
        position: 'relative',
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        flexShrink: 0,
        transition: 'background .15s',
        opacity: disabled ? 0.4 : 1,
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          ...(on ? { right: 2 } : { left: 2 }),
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: 'var(--sh-1)',
        }}
      />
    </button>
  )
}

export function MotionTiltSection() {
  const [pref, setPref] = useState<TiltPermission>('unknown')
  const [available, setAvailable] = useState(true)
  const [needsPermission, setNeedsPermission] = useState(false)
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState<string | null>(null)

  useEffect(() => {
    setPref(getTiltPermission())
    setAvailable(isTiltAvailable())
    setNeedsPermission(tiltRequiresPermission())
  }, [])

  const on = pref === 'granted'
  const disabled = !available

  async function handleToggle() {
    if (disabled || busy) return
    setBusy(true)
    setHint(null)
    try {
      if (on) {
        setTiltPermission('denied')
        setPref('denied')
      } else if (needsPermission) {
        const result = await requestTiltPermission()
        setPref(result)
        if (result === 'denied') {
          setHint(
            'Permission refusée. Activez le mouvement dans Réglages iOS > Safari > Mouvement et orientation.',
          )
        }
      } else {
        setTiltPermission('granted')
        setPref('granted')
      }
    } finally {
      setBusy(false)
    }
  }

  const subtext = !available
    ? 'Indisponible : connexion HTTPS requise pour le capteur d’orientation.'
    : (hint ??
      (needsPermission
        ? 'Anime la navbar selon l’inclinaison du téléphone (autorisation requise).'
        : 'Anime la navbar selon l’inclinaison du téléphone.'))

  return (
    <div
      style={{
        display: 'flex',
        padding: '12px 14px',
        borderBottom: '0.5px solid var(--c-divider)',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5 }}>Mouvement par inclinaison</div>
        <div style={{ fontSize: 11, color: 'var(--c-text-muted)', marginTop: 2 }}>{subtext}</div>
      </div>
      <CanvasSwitch
        on={on}
        disabled={disabled || busy}
        onChange={() => {
          void handleToggle()
        }}
        ariaLabel={`Mouvement par inclinaison ${on ? 'activé' : 'désactivé'}`}
      />
    </div>
  )
}
