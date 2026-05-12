'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { SignalementsTab } from './signalements-tab'
import { CommentairesTab } from './commentaires-tab'
import { ComptesTab } from './comptes-tab'
import { ContenusTab } from './contenus-tab'
import { AuditTab } from './audit-tab'

interface ModerationShellProps {
  activeTab: string
  initialCounts: {
    signalements: number
    commentaires: number
    comptes: number
    contenus: number
    audit: number
  }
  userRole: string
}

const tabs = [
  { key: 'signalements', label: 'Signalements' },
  { key: 'commentaires', label: 'Commentaires flaggés' },
  { key: 'comptes', label: 'Comptes à vérifier' },
  { key: 'contenus', label: 'Contenus signalés' },
  { key: 'audit', label: 'Audit' },
] as const

type TabKey = (typeof tabs)[number]['key']

export function ModerationShell({ activeTab, initialCounts, userRole }: ModerationShellProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [counts, setCounts] = useState(initialCounts)

  const setTab = useCallback(
    (key: TabKey) => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('tab', key)
      router.replace(`/admin/moderation?${params.toString()}`, { scroll: false })
    },
    [router, searchParams],
  )

  // Poll counters every 60s
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await fetch('/api/admin/moderation/counts')
        if (res.ok) {
          const data = (await res.json()) as typeof initialCounts
          setCounts(data)
        }
      } catch {
        // silent fail — keep existing counts
      }
    }

    void fetchCounts()
    const interval = setInterval(() => {
      void fetchCounts()
    }, 60000)
    return () => {
      clearInterval(interval)
    }
  }, [])

  const currentTab = tabs.some((t) => t.key === activeTab) ? (activeTab as TabKey) : 'signalements'

  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold">Dashboard de modération</h1>

      <nav aria-label="Onglets de modération" className="mb-6">
        <ul className="border-border flex flex-wrap gap-2 border-b pb-px">
          {tabs.map((tab) => {
            const count = counts[tab.key]
            const isActive = currentTab === tab.key
            return (
              <li key={tab.key}>
                <button
                  id={`tab-${tab.key}`}
                  onClick={() => {
                    setTab(tab.key)
                  }}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.key}`}
                  tabIndex={isActive ? 0 : -1}
                  className={`relative rounded-t-md px-4 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-background text-foreground border-border border border-b-transparent'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  {tab.label}
                  {count > 0 ? (
                    <span
                      className="bg-destructive ml-2 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full px-1 text-xs font-bold text-white"
                      aria-live="polite"
                    >
                      {count > 99 ? '99+' : count}
                    </span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div
        id={`panel-${currentTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${currentTab}`}
        className="mt-4"
      >
        {currentTab === 'signalements' ? <SignalementsTab /> : null}
        {currentTab === 'commentaires' ? <CommentairesTab /> : null}
        {currentTab === 'comptes' ? <ComptesTab /> : null}
        {currentTab === 'contenus' ? <ContenusTab /> : null}
        {currentTab === 'audit' ? <AuditTab userRole={userRole} /> : null}
      </div>
    </div>
  )
}
