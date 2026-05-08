import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CouleurLiturgiqueBadge } from './couleur-badge';

describe('CouleurLiturgiqueBadge', () => {
  it('renders correctly with default fallback color', () => {
    render(<CouleurLiturgiqueBadge couleur="inconnue" />);
    const badge = screen.getByText('Inconnue');
    expect(badge).toBeInTheDocument();
    // Default neutral color classes should be present
    expect(badge.className).toContain('bg-neutral-100');
  });

  it('renders correctly with vert color', () => {
    render(<CouleurLiturgiqueBadge couleur="vert" />);
    const badge = screen.getByText('Vert');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-green-100');
  });

  it('renders correctly with rouge color', () => {
    render(<CouleurLiturgiqueBadge couleur="rouge" />);
    const badge = screen.getByText('Rouge');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-red-100');
  });

  it('handles mixed case inputs gracefully', () => {
    render(<CouleurLiturgiqueBadge couleur="  vIoLeT  " />);
    const badge = screen.getByText('Violet'); 
    expect(badge.className).toContain('bg-purple-100');
  });
});
