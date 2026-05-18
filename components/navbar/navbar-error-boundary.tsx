'use client'

import { Component, type ReactNode } from 'react'

interface State {
  hasError: boolean
}

/**
 * Isolate navbar render errors so the rest of the app stays usable.
 *
 * Without this boundary, any unguarded global reference (e.g. iOS Safari
 * over HTTP returning `DeviceOrientationEvent === undefined`) crashes the
 * whole `(frontend)` segment and the user sees the full-page
 * "Une erreur est survenue" lockout. With it, the navbar quietly fails to
 * render but the rest of the page keeps working.
 */
export class NavbarErrorBoundary extends Component<{ children: ReactNode }, State> {
  override state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  override componentDidCatch(error: Error): void {
    if (typeof console !== 'undefined') {
      console.warn('[navbar] mount failed, rendering null:', error.message)
    }
  }

  override render(): ReactNode {
    if (this.state.hasError) return null
    return this.props.children
  }
}
