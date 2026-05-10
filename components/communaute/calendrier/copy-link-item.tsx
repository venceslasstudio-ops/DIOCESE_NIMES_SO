'use client'

import { useState } from 'react'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { LinkIcon, CheckIcon } from 'lucide-react'

interface Props {
  url: string
}

export function CopyLinkItem({ url }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      // ignore
    }
  }

  return (
    <DropdownMenuItem
      onClick={() => {
        void handleCopy()
      }}
      className="cursor-pointer"
    >
      {copied ? <CheckIcon className="mr-2 h-4 w-4" /> : <LinkIcon className="mr-2 h-4 w-4" />}
      {copied ? 'Lien copié' : 'Copier le lien'}
    </DropdownMenuItem>
  )
}
