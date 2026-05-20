import * as React from 'react'

import { cn } from '@/lib/utils/cn'

type CardSurface = 'cream' | 'peach' | 'sage' | 'white' | 'dark'

const surfaceClasses: Record<CardSurface, string> = {
  cream: 'bg-[var(--color-surface-cream,#f8f3ee)] text-[var(--color-text-on-surface)]',
  peach: 'bg-[var(--color-surface-peach)] text-[var(--color-text-on-surface)]',
  sage: 'bg-[var(--color-surface-sage)] text-[var(--color-text-on-surface)]',
  white: 'bg-[var(--color-surface-white,#ffffff)] text-[var(--color-text-on-surface)]',
  dark: 'bg-[var(--color-primary)] text-[#f8f3ee]',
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
        'relative overflow-hidden rounded-[12px] p-[var(--density-card-padding,40px)]',
        surfaceClasses[surface],
        elevated &&
          'shadow-[0_12px_28px_-18px_rgba(28,50,45,0.18),0_2px_6px_-2px_rgba(28,50,45,0.08)]',
        bordered && 'border border-[var(--color-border)]',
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
        'font-sans text-[11px] leading-[16.5px] font-semibold tracking-[1.65px] text-[var(--color-text-on-surface-muted,#485e59)] uppercase',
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
        'font-display text-[clamp(28px,4vw,48px)] leading-[1.05] font-normal tracking-[-0.02em]',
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
    className={cn(
      'text-[15px] leading-[24.375px] font-light text-[var(--color-text-on-surface-muted,#485e59)]',
      className,
    )}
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
