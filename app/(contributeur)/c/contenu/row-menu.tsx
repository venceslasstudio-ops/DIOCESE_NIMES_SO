'use client'

import { Dropdown, toast } from '@heroui/react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'

import { I } from '@/components/contributeur/icons'
import type { Status } from '@/components/contributeur/primitives'
import { changerStatutContenu } from '@/app/actions/contributeur/changer-statut'
import type { ContenuType } from '@/lib/contributeur/contenu-config'

const MUTABLE: ContenuType[] = ['annonce', 'evenement', 'homelie', 'vie-paroisse', 'groupe']

/** Menu d'actions par ligne (B6, audit 2026-06-19) : publier / repasser en
 *  brouillon sans ouvrir le composer. L'action serveur respecte la modération
 *  (contributeur → relecture). Le popover HeroUI portale hors de la carte
 *  (pas de clipping). */
export function ContenuRowMenu({
  type,
  id,
  status,
  href,
  titre,
}: {
  type: ContenuType
  id: number
  status: Status
  href: string
  titre: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const supportsStatut = MUTABLE.includes(type)
  const canPublish =
    supportsStatut && (status === 'draft' || status === 'rejected' || status === 'archived')
  const canUnpublish = supportsStatut && (status === 'published' || status === 'scheduled')

  function run(action: 'publish' | 'unpublish') {
    startTransition(async () => {
      const res = await changerStatutContenu(type, id, action)
      if (res.ok) {
        const msg =
          res.newStatut === 'published'
            ? 'Publié'
            : res.newStatut === 'review'
              ? 'Envoyé en relecture'
              : 'Repassé en brouillon'
        toast.success(msg)
        router.refresh()
      } else {
        toast.danger(res.error ?? 'Action impossible')
      }
    })
  }

  function onAction(key: React.Key) {
    if (key === 'edit') router.push(href)
    else if (key === 'publish') run('publish')
    else if (key === 'unpublish') run('unpublish')
  }

  return (
    <Dropdown>
      <Dropdown.Trigger
        aria-label={`Actions pour ${titre}`}
        isDisabled={pending}
        style={{
          width: 36,
          height: 36,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 9999,
          border: 'none',
          background: 'transparent',
          color: 'var(--c-text-muted)',
          cursor: 'pointer',
        }}
      >
        <I.kebab size={18} />
      </Dropdown.Trigger>
      <Dropdown.Popover placement="bottom end">
        <div className="c-app">
          <Dropdown.Menu onAction={onAction} aria-label="Actions du contenu">
            {canPublish ? (
              <Dropdown.Item id="publish" textValue="Publier maintenant">
                <I.send size={15} /> Publier maintenant
              </Dropdown.Item>
            ) : null}
            {canUnpublish ? (
              <Dropdown.Item id="unpublish" textValue="Repasser en brouillon">
                <I.refresh size={15} /> Repasser en brouillon
              </Dropdown.Item>
            ) : null}
            <Dropdown.Item id="edit" textValue="Modifier">
              <I.doc size={15} /> Modifier
            </Dropdown.Item>
          </Dropdown.Menu>
        </div>
      </Dropdown.Popover>
    </Dropdown>
  )
}
