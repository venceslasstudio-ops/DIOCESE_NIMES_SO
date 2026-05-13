import React from 'react'
import { WpSyncStatusBadge } from './wp-sync-status-badge'

export function WpSyncQueueTable({ docs }: { docs: unknown[] }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
        <thead>
          <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
            <th style={{ padding: '8px' }}>Date</th>
            <th style={{ padding: '8px' }}>Collection</th>
            <th style={{ padding: '8px' }}>Doc ID</th>
            <th style={{ padding: '8px' }}>Tentative</th>
            <th style={{ padding: '8px' }}>Statut</th>
            <th style={{ padding: '8px' }}>HTTP</th>
            <th style={{ padding: '8px' }}>Durée</th>
            <th style={{ padding: '8px' }}>Erreur</th>
          </tr>
        </thead>
        <tbody>
          {docs.map((item) => {
            const d = item as Record<string, unknown>
            return (
              <tr key={String(d.id)} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '8px' }}>
                  {new Date(d.createdAt as string).toLocaleString('fr-FR')}
                </td>
                <td style={{ padding: '8px' }}>{d.sourceCollection as string}</td>
                <td style={{ padding: '8px', fontFamily: 'monospace', fontSize: '12px' }}>
                  {String(d.sourceDocId).slice(0, 12)}…
                </td>
                <td style={{ padding: '8px' }}>{d.attemptNumber as number}</td>
                <td style={{ padding: '8px' }}>
                  <WpSyncStatusBadge status={d.status as string} />
                </td>
                <td style={{ padding: '8px' }}>{(d.httpStatus as number | undefined) ?? '-'}</td>
                <td style={{ padding: '8px' }}>{d.durationMs as number}ms</td>
                <td
                  style={{
                    padding: '8px',
                    maxWidth: '200px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {(d.errorMessage as string | undefined) ?? '-'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
