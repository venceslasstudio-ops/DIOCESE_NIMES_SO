import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { UserAvatar } from '@/components/user/user-avatar'

describe('UserAvatar', () => {
  it('renders photo when photoUrl is present', () => {
    render(
      <UserAvatar
        user={{ nom: 'Jean Dupont', photoUrl: 'https://example.com/photo.jpg' }}
        size="md"
      />,
    )
    const img = document.querySelector('img')
    expect(img).toBeTruthy()
    expect(img?.getAttribute('src')).toContain('photo.jpg')
  })

  it('renders initials when photo fails to load', () => {
    render(
      <UserAvatar
        user={{ nom: 'Jean Dupont', photoUrl: 'https://example.com/broken.jpg' }}
        size="md"
      />,
    )
    const img = document.querySelector('img')
    expect(img).toBeTruthy()
    // Simuler l'erreur de chargement
    if (img) fireEvent.error(img)
    // Après erreur, l'image disparaît et les initiales apparaissent
    expect(screen.getByText('JD')).toBeTruthy()
  })

  it('renders initials when no photo and no saint slug', () => {
    render(
      <UserAvatar user={{ nom: 'Marie Pierre', photoUrl: null, photoSaintSlug: null }} size="md" />,
    )
    expect(screen.getByText('MP')).toBeTruthy()
  })

  it('handles single-word name with 2 letters', () => {
    render(<UserAvatar user={{ nom: 'Cécile', photoUrl: null }} size="sm" />)
    expect(screen.getByText('CE')).toBeTruthy()
  })

  it('changes size based on prop', () => {
    const { container: xs } = render(<UserAvatar user={{ nom: 'A' }} size="xs" />)
    const { container: xl } = render(<UserAvatar user={{ nom: 'A' }} size="xl" />)
    expect(xs.querySelector('span')?.style.width).toBe('24px')
    expect(xl.querySelector('span')?.style.width).toBe('96px')
  })

  it('deterministic color for same name', () => {
    const { container: a } = render(<UserAvatar user={{ nom: 'Same' }} size="sm" />)
    const { container: b } = render(<UserAvatar user={{ nom: 'Same' }} size="sm" />)
    const classA = a.querySelector('span')?.className ?? ''
    const classB = b.querySelector('span')?.className ?? ''
    expect(classA).toBe(classB)
  })
})
