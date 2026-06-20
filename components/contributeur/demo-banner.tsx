import { I } from '@/components/contributeur/icons'

/**
 * Bandeau statique signalant un écran mockup (audit personas M5).
 * À poser en haut du contenu scrollable des pages non reliées aux données réelles.
 */
export function DemoBanner() {
  return (
    <div
      role="note"
      style={{
        margin: '6px 14px 10px',
        padding: '10px 12px',
        background: 'var(--pastel-amber)',
        color: 'var(--c-tertiary)',
        borderRadius: 12,
        display: 'flex',
        gap: 8,
        alignItems: 'flex-start',
        fontSize: 11.5,
        lineHeight: 1.45,
      }}
    >
      <I.info size={14} style={{ marginTop: 1 }} />
      <span>
        Aperçu avec données de démonstration : cet écran n&apos;est pas encore relié aux données
        réelles.
      </span>
    </div>
  )
}
