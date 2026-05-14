import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'

describe('FormField a11y', () => {
  it('associates label with input via htmlFor', () => {
    render(
      <FormField id="email" label="Email" required>
        <Input type="email" />
      </FormField>,
    )
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
  })

  it('shows required indicator', () => {
    render(
      <FormField id="name" label="Name" required>
        <Input />
      </FormField>,
    )
    expect(screen.getByText('*')).toBeInTheDocument()
  })

  it('displays error message in aria-live region', () => {
    render(
      <FormField id="pwd" label="Password" error="Required field">
        <Input type="password" />
      </FormField>,
    )
    const error = screen.getByText('Required field')
    expect(error).toHaveAttribute('aria-live', 'polite')
    expect(error).toHaveAttribute('id', 'pwd-error')
  })

  it('sets aria-invalid and aria-describedby on input when error is present', () => {
    render(
      <FormField id="pwd" label="Password" error="Required field">
        <Input type="password" />
      </FormField>,
    )
    const input = screen.getByLabelText(/password/i)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'pwd-error')
  })

  it('sets aria-required on input when required', () => {
    render(
      <FormField id="city" label="City" required>
        <Input />
      </FormField>,
    )
    const input = screen.getByLabelText(/city/i)
    expect(input).toHaveAttribute('aria-required', 'true')
  })
})
