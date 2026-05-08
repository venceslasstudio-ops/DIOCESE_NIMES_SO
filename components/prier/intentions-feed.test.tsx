import type * as React from 'react'
import { describe, it, expect, vi } from 'vitest'
import type { BasePayload } from 'payload'
import { render, screen } from '@testing-library/react'
import IntentionsFeed from '@/components/prier/intentions-feed'
import { getPayload } from '@/lib/payload/getPayloadHMR'

vi.mock('@/lib/payload/getPayloadHMR', () => ({
  getPayload: vi.fn(),
}))

// RSC testing workaround: wait for the component to render
const renderRSC = async (
  Component: (props: Record<string, unknown>) => Promise<React.ReactNode>,
  props: Record<string, unknown> = {},
) => {
  const result = await Component(props)
  return render(result as React.ReactElement)
}

describe('IntentionsFeed RSC', () => {
  it('renders a list of approved intentions', async () => {
    const mockPayload = {
      find: vi.fn().mockResolvedValue({
        docs: [
          {
            id: '1',
            texte: 'Prière pour la paix',
            anonyme: true,
            prenom: null,
            statut: 'approved',
            createdAt: new Date().toISOString(),
          },
          {
            id: '2',
            texte: 'Prière pour les malades',
            anonyme: false,
            prenom: 'Jean',
            statut: 'approved',
            createdAt: new Date().toISOString(),
          },
        ],
      }),
    }
    vi.mocked(getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    await renderRSC(IntentionsFeed as (props: Record<string, unknown>) => Promise<React.ReactNode>)

    expect(mockPayload.find).toHaveBeenCalledWith({
      collection: 'intentions-priere',
      where: {
        statut: {
          equals: 'approved',
        },
      },
      sort: '-createdAt',
      limit: 50,
      depth: 0,
    })

    expect(screen.getByText(/Prière pour la paix/i)).toBeInTheDocument()
    expect(screen.getByText(/Prière pour les malades/i)).toBeInTheDocument()
    expect(screen.getByText(/Anonyme/i)).toBeInTheDocument()
    expect(screen.getByText(/Jean/i)).toBeInTheDocument()
  })

  it('renders an empty state when no intentions exist', async () => {
    const mockPayload = {
      find: vi.fn().mockResolvedValue({ docs: [] }),
    }
    vi.mocked(getPayload).mockResolvedValue(mockPayload as unknown as BasePayload)

    await renderRSC(IntentionsFeed as (props: Record<string, unknown>) => Promise<React.ReactNode>)

    expect(screen.getByText(/Aucune intention pour le moment/i)).toBeInTheDocument()
  })
})
