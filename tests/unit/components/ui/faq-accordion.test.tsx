import { afterEach, describe, it, expect, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'

afterEach(cleanup)

import { FaqAccordion } from '@/components/ui/faq-accordion'

const items = [
  { question: 'Question 1', reponse: 'Réponse 1' },
  { question: 'Question 2', reponse: 'Réponse 2' },
  { question: 'Question 3', reponse: 'Réponse 3' },
]

describe('<FaqAccordion>', () => {
  it('rend toutes les questions et panneaux fermés', () => {
    render(<FaqAccordion items={items} />)
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(3)
    for (const btn of buttons) {
      expect(btn).toHaveAttribute('aria-expanded', 'false')
    }
  })

  it('ouvre un panneau au clic et le ferme au second clic', () => {
    render(<FaqAccordion items={items} />)
    const firstBtn = screen.getAllByRole('button')[0]!
    fireEvent.click(firstBtn)
    expect(firstBtn).toHaveAttribute('aria-expanded', 'true')

    fireEvent.click(firstBtn)
    expect(firstBtn).toHaveAttribute('aria-expanded', 'false')
  })

  it("n'ouvre qu'un panneau à la fois (accordion exclusif)", () => {
    render(<FaqAccordion items={items} />)
    const [btn1, btn2] = screen.getAllByRole('button')
    fireEvent.click(btn1!)
    fireEvent.click(btn2!)
    expect(btn1).toHaveAttribute('aria-expanded', 'false')
    expect(btn2).toHaveAttribute('aria-expanded', 'true')
  })

  it("notifie via onItemOpen seulement à l'ouverture", () => {
    const onItemOpen = vi.fn()
    render(<FaqAccordion items={items} onItemOpen={onItemOpen} />)
    const btn = screen.getAllByRole('button')[0]!
    fireEvent.click(btn)
    fireEvent.click(btn)
    expect(onItemOpen).toHaveBeenCalledTimes(1)
    expect(onItemOpen).toHaveBeenCalledWith('Question 1')
  })

  it('lie aria-controls et id pour chaque paire trigger/panel', () => {
    render(<FaqAccordion items={items} />)
    const buttons = screen.getAllByRole('button')
    for (const btn of buttons) {
      const targetId = btn.getAttribute('aria-controls')
      expect(targetId).toBeTruthy()
      const panel = document.getElementById(targetId!)
      expect(panel).toBeTruthy()
      expect(panel?.getAttribute('aria-labelledby')).toBe(btn.id)
    }
  })

  it('navigation clavier : ArrowDown déplace le focus vers le bouton suivant', () => {
    render(<FaqAccordion items={items} />)
    const buttons = screen.getAllByRole('button')
    buttons[0]!.focus()
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowDown' })
    expect(document.activeElement).toBe(buttons[1])
  })

  it('navigation clavier : End déplace vers le dernier bouton', () => {
    render(<FaqAccordion items={items} />)
    const buttons = screen.getAllByRole('button')
    buttons[0]!.focus()
    fireEvent.keyDown(buttons[0]!, { key: 'End' })
    expect(document.activeElement).toBe(buttons[2])
  })
})
