import { getCurrentUser } from '@/lib/auth/getCurrentUser'
import { redirect } from 'next/navigation'
import { isSuperAdmin } from '@/lib/payload/access'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export const metadata = {
  title: 'Backups',
}

export default async function BackupsDashboardPage() {
  const user = await getCurrentUser()
  if (!user || !isSuperAdmin(user)) {
    redirect('/admin')
  }

  const payload = await getPayload({ config: configPromise })

  const { docs } = await payload.find({
    collection: 'audit-logs',
    where: {
      action: { like: 'backup.%' },
    },
    sort: '-createdAt',
    limit: 30,
    overrideAccess: true,
  })

  const items = docs.map((d) => ({
    id: d.id,
    action: d.action,
    targetId: d.targetId,
    payloadDiff: d.payloadDiff as Record<string, unknown>,
    createdAt: d.createdAt,
  }))

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-bold">Backups</h1>
      <p className="mb-4 text-sm text-gray-600">
        Les backups contiennent des données personnelles chiffrées. Ne jamais télécharger en clair
        hors environnement sécurisé.
      </p>
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b">
            <th className="py-2">Date</th>
            <th className="py-2">Job</th>
            <th className="py-2">Statut</th>
            <th className="py-2">Durée (ms)</th>
            <th className="py-2">Taille</th>
            <th className="py-2">Erreur</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const diff = item.payloadDiff
            const status = (diff.status as string | undefined) ?? 'unknown'
            const isOk = status === 'completed'
            const error = diff.error as string | undefined
            return (
              <tr key={item.id} className="border-b">
                <td className="py-2 text-sm">{item.createdAt}</td>
                <td className="py-2 text-sm">{item.targetId}</td>
                <td className="py-2 text-sm">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-xs ${
                      isOk ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {status}
                  </span>
                </td>
                <td className="py-2 text-sm">
                  {diff.durationMs ? Number(diff.durationMs).toLocaleString() : '-'}
                </td>
                <td className="py-2 text-sm">
                  {diff.size ? Number(diff.size).toLocaleString() : '-'}
                </td>
                <td className="py-2 text-sm text-red-600">{error ?? '-'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
