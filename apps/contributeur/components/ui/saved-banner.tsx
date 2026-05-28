import { Check } from 'lucide-react'

type SavedBannerProps = {
  text?: string
  action?: string
}

export function SavedBanner({ text = 'Enregistré il y a 5 s', action }: SavedBannerProps) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 9999,
        background: 'var(--c-sage-soft)',
        color: 'var(--c-primary)',
        fontSize: 10.5,
        fontWeight: 500,
      }}
    >
      <Check size={12} /> {text}
      {action && <span style={{ marginLeft: 6, textDecoration: 'underline' }}>{action}</span>}
    </div>
  )
}
