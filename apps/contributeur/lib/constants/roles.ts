export type RoleId = 'pretre' | 'contributeur' | 'moderateur' | 'super'

export type Role = {
  id: RoleId
  label: string
  short: string
  color: string
  bg: string
}

export const ROLES: Record<RoleId, Role> = {
  pretre: {
    id: 'pretre',
    label: 'Prêtre',
    short: 'Prêtre',
    color: 'var(--c-or)',
    bg: 'var(--c-or-soft)',
  },
  contributeur: {
    id: 'contributeur',
    label: 'Contributeur',
    short: 'Contrib.',
    color: 'var(--c-primary)',
    bg: 'var(--c-sage-soft)',
  },
  moderateur: {
    id: 'moderateur',
    label: 'Modérateur',
    short: 'Modéra.',
    color: 'var(--lit-violet)',
    bg: '#ECE4F4',
  },
  super: {
    id: 'super',
    label: 'Super-admin',
    short: 'Super-admin',
    color: 'var(--c-tertiary-2)',
    bg: '#F4DDA8',
  },
}
