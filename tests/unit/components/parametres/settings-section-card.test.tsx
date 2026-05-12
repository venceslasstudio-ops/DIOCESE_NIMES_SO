import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { User } from 'lucide-react'

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

import { SettingsSectionCard } from '@/components/parametres/settings-section-card'

describe('SettingsSectionCard', () => {
  it('renders title, subtitle, and chevron', () => {
    render(
      <SettingsSectionCard
        href="/parametres/profil"
        icon={User}
        title="Profil"
        subtitle="Nom, paroisse, photo, bio"
        ariaLabel="Profil"
      />,
    )

    expect(screen.getByText('Profil')).toBeInTheDocument()
    expect(screen.getByText('Nom, paroisse, photo, bio')).toBeInTheDocument()
    expect(screen.getByLabelText('Profil')).toBeInTheDocument()
  })

  it('renders badge when provided', () => {
    render(
      <SettingsSectionCard
        href="/parametres/profil"
        icon={User}
        title="Profil"
        subtitle="Nom, paroisse, photo, bio"
        badge={{ label: 'Configuré', variant: 'success' }}
        ariaLabel="Profil"
      />,
    )

    expect(screen.getByText('Configuré')).toBeInTheDocument()
  })

  it('applies disabled styles when disabled', () => {
    const { container } = render(
      <SettingsSectionCard
        href="/parametres/profil"
        icon={User}
        title="Profil"
        subtitle="Nom, paroisse, photo, bio"
        disabled={true}
        ariaLabel="Profil"
      />,
    )

    const link = container.querySelector('a')
    expect(link).not.toBeNull()
    expect(link?.className).toContain('pointer-events-none')
    expect(link?.className).toContain('opacity-50')
  })
})
