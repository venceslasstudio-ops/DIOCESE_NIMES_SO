import type { ReactNode, CSSProperties } from 'react'

type DisplayProps = {
  children: ReactNode
  size?: number
  color?: string
  italic?: boolean
  weight?: number
  as?: 'h1' | 'h2' | 'h3'
  style?: CSSProperties
}

export function Display({
  children,
  size = 28,
  color = 'var(--c-text)',
  italic = false,
  weight = 500,
  as: Tag = 'h1',
  style,
}: DisplayProps) {
  return (
    <Tag
      style={{
        fontFamily: 'var(--ff-display)',
        fontSize: size,
        fontWeight: weight,
        lineHeight: 1.1,
        letterSpacing: '-0.02em',
        color,
        margin: 0,
        fontStyle: italic ? 'italic' : 'normal',
        ...style,
      }}
    >
      {children}
    </Tag>
  )
}
