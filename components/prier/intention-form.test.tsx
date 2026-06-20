global.ResizeObserver = class ResizeObserver {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  observe() {}
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  unobserve() {}
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  disconnect() {}
}
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { IntentionForm } from '@/components/prier/intention-form'

// Mock the server action
vi.mock('@/app/actions/soumettreIntention', () => ({
  soumettreIntention: vi.fn(),
}))

// Mock toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

describe('IntentionForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('renders the form with default values (anonyme=true)', () => {
    render(<IntentionForm />)

    expect(screen.getByLabelText(/Texte de votre intention/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/Rester anonyme/i)).toBeChecked()
    expect(screen.queryByLabelText(/Prénom/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Confier cette intention/i })).toBeInTheDocument()
  })

  it('shows prenom field when anonyme is unchecked', async () => {
    render(<IntentionForm />)
    const user = userEvent.setup()

    const anonymeCheckbox = screen.getByLabelText(/Rester anonyme/i)
    await user.click(anonymeCheckbox)

    expect(anonymeCheckbox).not.toBeChecked()
    expect(screen.getByLabelText(/Prénom/i)).toBeInTheDocument()
  })

  it('submits successfully and shows success toast', async () => {
    const { soumettreIntention } = await import('@/app/actions/soumettreIntention')
    const { toast } = await import('sonner')
    vi.mocked(soumettreIntention).mockResolvedValue({ success: true })

    render(<IntentionForm />)
    const user = userEvent.setup()

    await user.type(
      screen.getByLabelText(/Texte de votre intention/i),
      'Prière pour la paix dans le monde',
    )
    await user.click(screen.getByRole('button', { name: /Confier cette intention/i }))

    await waitFor(() => {
      expect(soumettreIntention).toHaveBeenCalledWith({
        texte: 'Prière pour la paix dans le monde',
        anonyme: true,
        prenom: '',
      })
    })

    expect(toast.success).toHaveBeenCalledWith(
      'Votre intention a été confiée, elle sera publiée après relecture',
    )

    // Confirmation inline persistante (remplace le formulaire)
    const confirmation = await screen.findByTestId('intention-confirmation')
    expect(confirmation).toHaveTextContent(/Votre intention a bien été transmise/i)
    expect(confirmation).toHaveTextContent(/lue par l'équipe avant publication/i)
    expect(screen.queryByLabelText(/Texte de votre intention/i)).not.toBeInTheDocument()

    // « Confier une autre intention » ré-affiche un formulaire vierge
    await user.click(screen.getByRole('button', { name: /Confier une autre intention/i }))
    expect(screen.getByLabelText(/Texte de votre intention/i)).toHaveValue('')
  })

  it('shows validation errors', async () => {
    render(<IntentionForm />)
    const user = userEvent.setup()

    // Submit empty form
    await user.click(screen.getByRole('button', { name: /Confier cette intention/i }))

    expect(await screen.findByText(/L'intention est requise/i)).toBeInTheDocument()

    // Check prenom validation
    await user.click(screen.getByLabelText(/Rester anonyme/i))
    await user.click(screen.getByRole('button', { name: /Confier cette intention/i }))
    expect(await screen.findByText(/Le prénom est requis/i)).toBeInTheDocument()
  })
})
