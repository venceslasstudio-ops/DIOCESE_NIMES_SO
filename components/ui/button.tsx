import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '@/lib/utils/cn'

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center whitespace-nowrap',
    'font-sans font-semibold',
    'text-[13px] leading-4',
    'transition-all duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--c-bg)]',
    'disabled:pointer-events-none disabled:opacity-50',
    'rounded-[12px]',
    'gap-2',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-[var(--c-secondary)] text-white',
          'hover:bg-[#162032] hover:shadow-[var(--sh-3)]',
          'active:scale-[0.98]',
        ].join(' '),
        primary: [
          'bg-[var(--c-secondary)] text-white',
          'hover:bg-[#162032] hover:shadow-[var(--sh-3)]',
          'active:scale-[0.98]',
        ].join(' '),
        accent: [
          'bg-[var(--c-sage-soft)] text-[var(--c-secondary)]',
          'hover:brightness-[0.98] hover:shadow-[var(--sh-1)]',
          'active:scale-[0.98]',
        ].join(' '),
        secondary: [
          'bg-[var(--c-surface)] text-[var(--c-text)]',
          'border border-[var(--c-border)]',
          'hover:bg-[var(--c-neutral-50)] hover:border-[var(--c-border-strong)] hover:shadow-[var(--sh-1)]',
          'active:scale-[0.98]',
        ].join(' '),
        outline: [
          'bg-transparent text-[var(--c-primary)]',
          'border border-[var(--c-primary)]',
          'hover:bg-[var(--c-primary)] hover:text-white',
        ].join(' '),
        destructive: ['bg-[var(--c-urgent)] text-white', 'hover:brightness-90'].join(' '),
        ghost: [
          'bg-transparent text-[var(--c-text-secondary)]',
          'hover:bg-[var(--c-neutral-100)]',
        ].join(' '),
        link: [
          'bg-transparent text-[var(--c-secondary)]',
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
