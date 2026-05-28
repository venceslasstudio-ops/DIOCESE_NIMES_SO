import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../../lib/utils/cn'

/**
 * Button — version copiée du repo principal `components/ui/button.tsx`.
 * Garde la même API pour faciliter la réutilisation des pages migrées.
 */
const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap',
    'font-sans font-semibold uppercase tracking-[1.65px]',
    'text-[11px] leading-[16.5px]',
    'transition-all duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'rounded-full',
    'gap-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default: 'bg-[var(--color-primary)] text-[#f8f3ee] hover:bg-[#243b35] active:scale-[0.98]',
        primary: 'bg-[var(--color-primary)] text-[#f8f3ee] hover:bg-[#243b35] active:scale-[0.98]',
        secondary:
          'bg-transparent text-[var(--color-text-primary)] border border-[rgba(122,158,126,0.45)] hover:bg-[rgba(122,158,126,0.08)]',
        outline:
          'bg-transparent text-[var(--color-primary)] border border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[#f8f3ee]',
        ghost: 'bg-transparent text-[var(--color-text-primary)] hover:bg-[rgba(122,158,126,0.08)]',
      },
      size: {
        default: 'h-12 px-6 py-4',
        sm: 'h-10 px-4 py-2 text-[10px]',
        lg: 'h-14 px-8 py-4',
        icon: 'h-12 w-12 p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    )
  },
)
Button.displayName = 'Button'

export { Button, buttonVariants }
