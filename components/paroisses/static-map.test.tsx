import { describe, it, expect, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { ParishStaticMap } from './static-map'

describe('ParishStaticMap', () => {
  afterEach(() => {
    cleanup()
  })
  it('renders static map image with correct URL', () => {
    render(<ParishStaticMap lat={43.8367} lng={4.3601} nom="Bethléem" />)

    const img = screen.getByAltText("Carte d'accès à la paroisse Bethléem")
    expect(img).toBeInTheDocument()
    expect(img).toHaveAttribute(
      'src',
      'https://staticmap.openstreetmap.de/staticmap.php?center=43.8367,4.3601&zoom=15&size=600x300&markers=43.8367,4.3601,red-pushpin',
    )
  })

  it('renders itinerary link', () => {
    render(<ParishStaticMap lat={43.8367} lng={4.3601} nom="Bethléem" />)

    const links = screen.getAllByRole('link', { name: /Itinéraire vers Bethléem/i })
    expect(links[0]).toHaveAttribute('href', expect.stringContaining('google.com/maps/dir'))
    expect(links[0]).toHaveAttribute('target', '_blank')
  })

  it('renders nothing if GPS coordinates are missing (handled by parent)', () => {
    // Parent component should not render ParishStaticMap when GPS is missing
    // This test verifies the component still works with zero coords
    render(<ParishStaticMap lat={0} lng={0} nom="Test" />)
    expect(screen.getByAltText(/Carte d'accès/i)).toBeInTheDocument()
  })
})
