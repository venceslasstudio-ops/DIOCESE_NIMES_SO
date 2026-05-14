import { describe, it, expect } from 'vitest'
import { markdownToLexical } from '../../../scripts/seed/lib/lexical-from-markdown'

describe('markdownToLexical', () => {
  it('converts a simple paragraph', () => {
    const doc = markdownToLexical('Hello world')
    expect(doc.root.type).toBe('root')
    expect(doc.root.children).toHaveLength(1)
    expect(doc.root.children[0]?.type).toBe('paragraph')
    expect((doc.root.children[0] as { children: { text: string }[] }).children[0]?.text).toBe(
      'Hello world',
    )
  })

  it('converts bold text', () => {
    const doc = markdownToLexical('**bold** text')
    const para = doc.root.children[0] as { children: { text: string; format?: number }[] }
    expect(para.children[0]?.text).toBe('bold')
    expect(para.children[0]?.format).toBe(1)
    expect(para.children[1]?.text).toBe(' text')
  })

  it('converts bullet list', () => {
    const doc = markdownToLexical('- item 1\n- item 2')
    expect(doc.root.children[0]?.type).toBe('list')
    const list = doc.root.children[0] as { children: { type: string; value: number }[] }
    expect(list.children).toHaveLength(2)
    expect(list.children[0]?.value).toBe(1)
  })

  it('returns empty paragraph for empty string', () => {
    const doc = markdownToLexical('')
    expect(doc.root.children).toHaveLength(1)
    expect(doc.root.children[0]?.type).toBe('paragraph')
  })
})
