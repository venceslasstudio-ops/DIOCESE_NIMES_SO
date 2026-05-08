import type { CollectionConfig } from 'payload'

import { isSuperAdmin } from '../lib/payload/access'

// Table immuable : INSERT uniquement via overrideAccess depuis lib/audit/log-transition.ts.
// UPDATE et DELETE bloqués même pour super-admin — INSERT-only par design.
//
// Scope (2026-05-08) : transitions de statut des collections Annonces et ModerationTickets.
// Pour étendre à une nouvelle collection : utiliser AuditLogAfterChange dans ses hooks.
export const AuditLogs: CollectionConfig = {
  slug: 'audit-logs',
  labels: { singular: "Journal d'audit", plural: "Journal d'audit" },
  admin: {
    useAsTitle: 'action',
    defaultColumns: ['action', 'targetType', 'targetId', 'userId', 'createdAt'],
    description: 'Journal immuable des transitions de statut (lecture super-admin uniquement).',
  },
  access: {
    read: ({ req: { user } }) => isSuperAdmin(user),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  timestamps: true,
  fields: [
    { name: 'userId', type: 'text', required: true },
    { name: 'action', type: 'text', required: true },
    { name: 'targetType', type: 'text', required: true },
    { name: 'targetId', type: 'text', required: true },
    { name: 'payloadDiff', type: 'json', required: true },
  ],
}

export default AuditLogs
