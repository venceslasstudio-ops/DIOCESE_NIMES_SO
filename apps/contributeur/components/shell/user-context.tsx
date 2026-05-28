'use client'

import { createContext, useContext, type ReactNode } from 'react'

export type ShellUser = {
  id: string
  name: string
  email: string
  role: string
  photoUrl: string | null
} | null

const UserContext = createContext<ShellUser>(null)

export function UserProvider({ user, children }: { user: ShellUser; children: ReactNode }) {
  return <UserContext.Provider value={user}>{children}</UserContext.Provider>
}

export function useShellUser(): ShellUser {
  return useContext(UserContext)
}
