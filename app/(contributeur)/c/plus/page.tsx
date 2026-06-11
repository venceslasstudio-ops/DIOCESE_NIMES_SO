import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** L'ancien hub /c/plus est supprimé ; son contenu utile vit dans /c/profil. */
export default function PlusPage() {
  redirect('/c/profil')
}
