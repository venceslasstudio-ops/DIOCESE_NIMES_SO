'use client'

import { useEffect } from 'react'

export function PageRequestId() {
  useEffect(() => {
    if (document.querySelector('meta[name="x-request-id"]')) return
    const meta = document.createElement('meta')
    meta.name = 'x-request-id'
    meta.content = crypto.randomUUID()
    document.head.appendChild(meta)
  }, [])
  return null
}
