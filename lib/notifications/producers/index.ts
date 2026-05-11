import type { DispatchEvent, NotificationIntent } from '../dispatcher-types'

import { detect as detectAnnonces } from './annonces'
import { detect as detectCommentaires } from './commentaires'
import { detect as detectEvenements } from './evenements'
import { detect as detectHomelies } from './homelies'
import { detect as detectIntentions } from './intentions'
import { detect as detectMessages } from './messages'
import { detect as detectMissions } from './missions'
import { detect as detectVieParoisse } from './vie-paroisse'

type ProducerFn = (event: DispatchEvent) => NotificationIntent | null

/** Tous les producteurs, exécutés en séquence jusqu'au premier résultat non-null */
export const ALL_PRODUCERS: ProducerFn[] = [
  detectAnnonces,
  detectHomelies,
  detectEvenements,
  detectMissions,
  detectIntentions,
  detectVieParoisse,
  detectCommentaires,
  detectMessages,
]
