import Image from 'next/image'
import Link from 'next/link'
import { getInitiales, getAvatarColor } from '../../../lib/utils/initiales-avatar'
import type { Groupe, Paroisse } from '../../../payload-types'

const CATEGORIE_LABELS: Record<string, string> = {
  chorale: 'Chorale',
  catechese: 'Catéchèse',
  scouts: 'Scouts',
  eap: 'EAP',
  'equipes-notre-dame': 'Équipes Notre-Dame',
  'saint-vincent': 'Saint-Vincent-de-Paul',
  jeunes: 'Jeunes',
  seniors: 'Seniors',
  service: 'Service',
  liturgie: 'Liturgie',
  autre: 'Autre',
}

interface Props {
  groupe: Groupe
  showParoisse?: boolean
  priority?: boolean
}

function resolveParoisse(p: Groupe['paroisse']): Paroisse | null {
  if (!p || typeof p === 'number') return null
  return p
}

function resolveMedia(m: Groupe['image']): { url?: string | null } | null {
  if (!m || typeof m === 'number') return null
  return m
}

export function GroupeCard({ groupe, showParoisse = true, priority = false }: Props) {
  const paroisse = resolveParoisse(groupe.paroisse)
  const image = resolveMedia(groupe.image)
  const hasImage = !!image?.url

  return (
    <article className="border-border bg-card hover:border-primary/40 group flex flex-col overflow-hidden rounded-xl border transition-colors">
      <Link href={`/communaute/groupes/${groupe.slug ?? ''}`} className="flex flex-col">
        <div className="relative aspect-square w-full overflow-hidden bg-gray-100">
          {hasImage && image.url ? (
            <Image
              src={image.url}
              alt={groupe.nom}
              fill
              className="object-cover transition-transform group-hover:scale-[1.02]"
              priority={priority}
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-2xl font-bold text-white"
              style={{ backgroundColor: getAvatarColor(groupe.nom) }}
            >
              {getInitiales(groupe.nom)}
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="bg-primary/10 text-primary inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium">
              {CATEGORIE_LABELS[groupe.categorieGroupe] ?? groupe.categorieGroupe}
            </span>
            {showParoisse && paroisse ? (
              <span
                className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium"
                style={{
                  backgroundColor: paroisse.couleur ? `${paroisse.couleur}20` : '#E5E7EB',
                  color: paroisse.couleur ?? '#374151',
                }}
              >
                {paroisse.nomCourt ?? paroisse.nom}
              </span>
            ) : null}
          </div>

          <h3 className="text-foreground group-hover:text-primary mb-1 text-lg font-semibold transition-colors">
            {groupe.nom}
          </h3>

          {groupe.responsable.nom ? (
            <p className="text-muted-foreground text-sm">
              Responsable : {groupe.responsable.nom}
            </p>
          ) : null}
        </div>
      </Link>
    </article>
  )
}
