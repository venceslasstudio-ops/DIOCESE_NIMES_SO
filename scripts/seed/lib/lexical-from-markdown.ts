/**
 * Convertisseur simplifié Markdown → Lexical JSON (Payload CMS v3).
 *
 * Gère : paragraphes, bold (*text*), italic (_text_), liens [text](url),
 * listes à puces (- item).
 *
 * Ne couvre pas les tables, images inline, etc. — suffisant pour le seed
 * de contenu paroissial.
 */

interface LexicalTextNode {
  type: 'text'
  text: string
  format: number
  detail: number
  mode: 'normal'
  style: string
  version: 1
}

interface LexicalLinkNode {
  type: 'link'
  url: string
  children: LexicalTextNode[]
  version: 1
  direction: null
  format: string
  indent: 0
}

interface LexicalListItemNode {
  type: 'listitem'
  children: (LexicalTextNode | LexicalLinkNode)[]
  version: 1
  value: number
  direction: null
  format: string
  indent: 0
}

interface LexicalListNode {
  type: 'list'
  listType: 'bullet'
  children: LexicalListItemNode[]
  version: 1
  direction: null
  format: string
  indent: 0
  start: 1
  tag: 'ul'
}

interface LexicalParagraphNode {
  type: 'paragraph'
  children: (LexicalTextNode | LexicalLinkNode)[]
  version: 1
  direction: null
  format: string
  indent: 0
  textStyle: string
  textFormat: number
}

interface LexicalRoot {
  type: 'root'
  children: (LexicalParagraphNode | LexicalListNode)[]
  version: 1
  direction: null
  format: string
  indent: 0
}

export interface LexicalDoc {
  root: LexicalRoot
}

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 2

function parseInline(text: string): (LexicalTextNode | LexicalLinkNode)[] {
  const nodes: (LexicalTextNode | LexicalLinkNode)[] = []
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(...parseTextFormatting(text.slice(lastIndex, match.index)))
    }
    nodes.push({
      type: 'link',
      url: match[2] ?? '',
      children: parseTextFormatting(match[1] ?? ''),
      version: 1,
      direction: null,
      format: '',
      indent: 0,
    })
    lastIndex = linkRegex.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push(...parseTextFormatting(text.slice(lastIndex)))
  }

  if (nodes.length === 0) {
    nodes.push({
      type: 'text',
      text: '',
      format: 0,
      detail: 0,
      mode: 'normal',
      style: '',
      version: 1,
    })
  }

  return nodes
}

function parseTextFormatting(text: string): LexicalTextNode[] {
  const nodes: LexicalTextNode[] = []
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*|_([^_]+)_)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push({
        type: 'text',
        text: text.slice(lastIndex, match.index),
        format: 0,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    }
    const boldText = match[2]
    const italicText = match[3] ?? match[4]
    if (boldText) {
      nodes.push({
        type: 'text',
        text: boldText,
        format: FORMAT_BOLD,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    } else if (italicText) {
      nodes.push({
        type: 'text',
        text: italicText,
        format: FORMAT_ITALIC,
        detail: 0,
        mode: 'normal',
        style: '',
        version: 1,
      })
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push({
      type: 'text',
      text: text.slice(lastIndex),
      format: 0,
      detail: 0,
      mode: 'normal',
      style: '',
      version: 1,
    })
  }

  if (nodes.length === 0) {
    nodes.push({ type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 })
  }

  return nodes
}

export function markdownToLexical(markdown: string): LexicalDoc {
  const lines = markdown.split('\n')
  const rootChildren: (LexicalParagraphNode | LexicalListNode)[] = []

  let i = 0
  while (i < lines.length) {
    const line = lines[i]?.trim() ?? ''

    if (line === '') {
      i++
      continue
    }

    // Liste à puces
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const listItems: LexicalListItemNode[] = []
      while (i < lines.length) {
        const l = lines[i]?.trim() ?? ''
        if (!l.startsWith('- ') && !l.startsWith('* ')) break
        const itemText = l.slice(2)
        listItems.push({
          type: 'listitem',
          children: parseInline(itemText),
          version: 1,
          value: listItems.length + 1,
          direction: null,
          format: '',
          indent: 0,
        })
        i++
      }
      rootChildren.push({
        type: 'list',
        listType: 'bullet',
        children: listItems,
        version: 1,
        direction: null,
        format: '',
        indent: 0,
        start: 1,
        tag: 'ul',
      })
      continue
    }

    // Paragraphe normal
    rootChildren.push({
      type: 'paragraph',
      children: parseInline(line),
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      textStyle: '',
      textFormat: 0,
    })
    i++
  }

  // Si vide, on met au moins un paragraphe vide
  if (rootChildren.length === 0) {
    rootChildren.push({
      type: 'paragraph',
      children: [
        { type: 'text', text: '', format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
      ],
      version: 1,
      direction: null,
      format: '',
      indent: 0,
      textStyle: '',
      textFormat: 0,
    })
  }

  return {
    root: {
      type: 'root',
      children: rootChildren,
      version: 1,
      direction: null,
      format: '',
      indent: 0,
    },
  }
}
