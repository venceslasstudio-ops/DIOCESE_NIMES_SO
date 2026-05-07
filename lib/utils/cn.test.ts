import { describe, it, expect } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('fusionne des classes simples', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it('résout les conflits Tailwind (la dernière classe gagne)', () => {
    expect(cn('p-4', 'p-8')).toBe('p-8')
  })

  it('filtre les falsy values', () => {
    expect(cn('foo', false, null, undefined, 'bar')).toBe('foo bar')
  })

  it('accepte les objets conditionnels', () => {
    expect(cn({ 'font-bold': true, italic: false })).toBe('font-bold')
  })

  it('accepte les tableaux de classes', () => {
    expect(cn(['foo', 'bar'])).toBe('foo bar')
  })

  it('retourne une chaîne vide sans arguments', () => {
    expect(cn()).toBe('')
  })

  it('fusionne classes responsive Tailwind sans doublon', () => {
    const result = cn('text-sm', 'text-lg')
    expect(result).toBe('text-lg')
  })
})
