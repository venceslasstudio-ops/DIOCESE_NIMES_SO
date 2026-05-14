'use client'

import * as React from 'react'
import { cn } from '@/lib/utils/cn'
import { Label } from './label'

interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  error?: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function FormField({
  id,
  label,
  required = false,
  error,
  description,
  children,
  className,
}: FormFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const descId = description ? `${id}-desc` : undefined
  const ariaDescribedBy = [descId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="flex items-center gap-1">
        {label}
        {required ? (
          <>
            <span aria-hidden="true">*</span>
            <span className="sr-only">(obligatoire)</span>
          </>
        ) : null}
      </Label>
      {description ? (
        <p id={descId} className="text-muted-foreground text-sm">
          {description}
        </p>
      ) : null}
      <div>
        {React.isValidElement(children)
          ? React.cloneElement(
              children as React.ReactElement<{
                id?: string
                'aria-required'?: string
                'aria-invalid'?: string
                'aria-describedby'?: string
              }>,
              {
                id,
                'aria-required': required ? 'true' : undefined,
                'aria-invalid': error ? 'true' : undefined,
                'aria-describedby': ariaDescribedBy,
              },
            )
          : children}
      </div>
      {error ? (
        <p
          id={errorId}
          className="text-destructive text-sm font-medium"
          aria-live="polite"
          aria-atomic="true"
        >
          {error}
        </p>
      ) : null}
    </div>
  )
}
