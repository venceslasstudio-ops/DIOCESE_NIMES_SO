import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils/cn'

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap',
    'font-sans font-semibold uppercase tracking-[1.65px]',
    'text-[11px] leading-[16.5px]',
    'transition-all duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-background)]',
    'disabled:pointer-events-none disabled:opacity-50',
    'rounded-full',
    'gap-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-[var(--color-primary)] text-[#f8f3ee]',
          'hover:bg-[#243b35] hover:shadow-[0_10px_30px_-12px_rgba(28,50,45,0.6)]',
          'active:scale-[0.98]',
        ].join(' '),
        primary: [
          'bg-[var(--color-primary)] text-[#f8f3ee]',
          'hover:bg-[#243b35] hover:shadow-[0_10px_30px_-12px_rgba(28,50,45,0.6)]',
          'active:scale-[0.98]',
        ].join(' '),
        accent: [
          'bg-[var(--color-accent)] text-[var(--color-primary)]',
          'hover:brightness-95 hover:shadow-[0_10px_30px_-12px_rgba(235,181,82,0.55)]',
          'active:scale-[0.98]',
        ].join(' '),
        secondary: [
          'bg-transparent text-[var(--color-text-primary)]',
          'border border-[rgba(169,184,181,0.3)]',
          'hover:bg-[rgba(248,243,238,0.06)] hover:border-[rgba(169,184,181,0.6)]',
          'active:scale-[0.98]',
        ].join(' '),
        outline: [
          'bg-transparent text-[var(--color-primary)]',
          'border border-[var(--color-primary)]',
          'hover:bg-[var(--color-primary)] hover:text-[#f8f3ee]',
        ].join(' '),
        destructive: ['bg-[var(--color-destructive)] text-[#f8f3ee]', 'hover:brightness-90'].join(
          ' ',
        ),
        ghost: [
          'bg-transparent text-[var(--color-text-primary)]',
          'hover:bg-[rgba(248,243,238,0.06)]',
        ].join(' '),
        link: [
          'bg-transparent text-[var(--color-accent)] uppercase tracking-[1.65px]',
          'p-0 underline-offset-4 hover:underline',
          'rounded-none',
        ].join(' '),
      },
      size: {
        default: 'h-12 px-6 py-4',
        sm: 'h-10 px-4 py-2 text-[10px]',
        lg: 'h-14 px-8 py-4',
        xl: 'h-16 px-10 py-5 text-[12px]',
        icon: 'h-12 w-12 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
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
