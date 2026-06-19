import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { HomelieCard } from '../../../../../components/prier/homelies/homelie-card'
import type { Homelie } from '../../../../../payload-types'

describe('HomelieCard', () => {
  const mockHomelie: Homelie = {
    id: 1,
    titre: 'Homélie du 4e dimanche de Carême',
    slug: 'homelie-4-careme',
    pretre: 'Père Pierre',
    date: '2024-03-10T10:00:00.000Z',
    paroisse: {
      id: 2,
      nom: 'Saint-Pierre',
      slug: 'saint-pierre',
      couleur: 'blue',
      updatedAt: '2024-03-10T10:00:00.000Z',
      createdAt: '2024-03-10T10:00:00.000Z',
    },
    audio: 123,
    transcript: {
      root: { children: [], direction: null, format: '', indent: 0, type: 'root', version: 1 },
    },
    updatedAt: '2024-03-10T10:00:00.000Z',
    createdAt: '2024-03-10T10:00:00.000Z',
  }

  it('affiche le titre, prêtre et date', () => {
    render(<HomelieCard homelie={mockHomelie} showParoisse={false} />)

    expect(screen.getByText('Homélie du 4e dimanche de Carême')).toBeInTheDocument()
    // Méta fusionnée (refonte A2) : « Père Pierre · 10 mars 2024 ».
    expect(screen.getByText(/Père Pierre/)).toBeInTheDocument()
    expect(screen.getByText(/10 mars 2024/)).toBeInTheDocument()
  })

  it('affiche la paroisse si demandée', () => {
    render(<HomelieCard homelie={mockHomelie} showParoisse={true} />)
    expect(screen.getByText(/Saint-Pierre/)).toBeInTheDocument()
  })

  it('affiche les icônes audio et texte si présents', () => {
    const { container } = render(<HomelieCard homelie={mockHomelie} showParoisse={true} />)
    // Audio (Headphones icon)
    expect(container.querySelector('.lucide-headphones')).toBeInTheDocument()
    // Transcript (FileText icon)
    expect(container.querySelector('.lucide-file-text')).toBeInTheDocument()
  })

  it('masque les icônes si absents', () => {
    const homelieSansRien = {
      ...mockHomelie,
      audio: null,
      transcript: null,
    } as unknown as Homelie

    const { container } = render(<HomelieCard homelie={homelieSansRien} showParoisse={true} />)
    expect(container.querySelector('.lucide-headphones')).not.toBeInTheDocument()
    expect(container.querySelector('.lucide-file-text')).not.toBeInTheDocument()
  })
})
