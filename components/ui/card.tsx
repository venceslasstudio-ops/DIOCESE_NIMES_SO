import * as React from 'react'

import { cn } from '@/lib/utils/cn'

/** `cream` est un alias déprécié de `soft` (renommage v3, valeurs inchangées). */
type CardSurface = 'soft' | 'cream' | 'peach' | 'sage' | 'white' | 'dark'

const surfaceClasses: Record<CardSurface, string> = {
  soft: 'bg-[var(--c-neutral-100)] text-[var(--c-text)]',
  cream: 'bg-[var(--c-neutral-100)] text-[var(--c-text)]',
  peach: 'bg-[var(--c-sage-soft)] text-[var(--c-text)]',
  sage: 'bg-[var(--c-sage-soft)] text-[var(--c-text)]',
  white: 'bg-white text-[var(--c-text)]',
  dark: 'bg-[var(--c-primary)] text-white',
}

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  surface?: CardSurface
  elevated?: boolean
  bordered?: boolean
}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, surface = 'white', elevated = true, bordered = false, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'relative overflow-hidden rounded-[16px] p-[var(--density-card-padding,24px)]',
        surfaceClasses[surface],
        elevated && 'shadow-[var(--sh-2)]',
        bordered && 'border border-[rgba(226,232,240,0.6)]',
        className,
      )}
      {...props}
    />
  ),
)
Card.displayName = 'Card'

const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col gap-2', className)} {...props} />
  ),
)
CardHeader.displayName = 'CardHeader'

const CardEyebrow = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        'font-sans text-[11px] leading-4 font-semibold tracking-[0.08em] text-[var(--c-text-muted)] uppercase',
        className,
      )}
      {...props}
    />
  ),
)
CardEyebrow.displayName = 'CardEyebrow'

const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, children, ...props }, ref) => (
    <h2
      ref={ref}
      className={cn(
        'font-display text-[clamp(22px,3.5vw,32px)] leading-[1.1] font-semibold tracking-[-0.025em]',
        className,
      )}
      {...props}
    >
      {children}
    </h2>
  ),
)
CardTitle.displayName = 'CardTitle'

const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn('text-[15px] leading-6 font-normal text-[var(--c-text-secondary)]', className)}
    {...props}
  />
))
CardDescription.displayName = 'CardDescription'

const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mt-6 flex flex-col gap-3', className)} {...props} />
  ),
)
CardContent.displayName = 'CardContent'

const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mt-8 flex items-center gap-3', className)} {...props} />
  ),
)
CardFooter.displayName = 'CardFooter'

export { Card, CardHeader, CardFooter, CardTitle, CardDescription, CardContent, CardEyebrow }
export type { CardProps, CardSurface }
