import { PageSkeleton } from '@/app/(frontend)/_shared/page-skeleton'

/**
 * Boundary scopée à ce seul segment (cf. _shared/page-skeleton.tsx, audit M8) :
 * ne recouvre aucun segment dynamique [slug], les 404 restent de vrais 404.
 */
export default function Loading() {
  return <PageSkeleton />
}
