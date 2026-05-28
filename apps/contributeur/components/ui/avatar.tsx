type AvatarProps = {
  name: string
  size?: number
  color?: string
  src?: string
}

const PALETTE = [
  'var(--p-bethleem)',
  'var(--p-nde)',
  'var(--p-caissargues)',
  'var(--p-stpierre)',
  'var(--p-stcesaire)',
  'var(--c-tertiary)',
]

export function Avatar({ name, size = 36, color, src }: AvatarProps) {
  const init = (name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const hash = (name || '').split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  const bg = color || PALETTE[hash % PALETTE.length]
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: src ? '#eee' : bg,
        color: '#fff',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.38,
        fontWeight: 600,
        letterSpacing: 0.4,
        flexShrink: 0,
        overflow: 'hidden',
        backgroundImage: src ? `url(${src})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {!src && init}
    </div>
  )
}
