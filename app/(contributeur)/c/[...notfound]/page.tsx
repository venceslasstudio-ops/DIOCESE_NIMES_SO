import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

/** Catch-all des chemins /c/* non matchés (B8, audit 2026-06-19). Les routes
 *  explicites priment ; seuls les chemins vraiment introuvables arrivent ici et
 *  déclenchent le not-found contributeur (shell /c) au lieu du 404 du frontend
 *  public — contournement de la limite Next sur les multi-root-layouts. */
export default function ContributeurCatchAll() {
  notFound()
}
