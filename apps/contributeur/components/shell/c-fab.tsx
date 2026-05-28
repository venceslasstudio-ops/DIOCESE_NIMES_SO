'use client'

import Link from 'next/link'
import { Plus } from 'lucide-react'

type CFabProps = {
  label?: string
  href?: string
}

export function CFab({ label = 'Créer', href = '/contenu/nouveau' }: CFabProps) {
  return (
    <Link
      href={href}
      className="contrib-fab"
      style={{
        position: 'fixed',
        bottom: 90,
        height: 52,
        padding: '0 20px 0 18px',
        borderRadius: 9999,
        background: 'var(--c-primary)',
        color: '#F4EFE7',
        border: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        boxShadow: '0 12px 32px -8px rgba(28,50,45,0.45)',
        fontSize: 12.5,
        fontWeight: 600,
        letterSpacing: 0.06,
        textTransform: 'uppercase',
        cursor: 'pointer',
        zIndex: 15,
        textDecoration: 'none',
      }}
    >
      <Plus size={18} />
      {label}
    </Link>
  )
}
