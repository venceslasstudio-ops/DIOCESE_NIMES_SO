import { unstable_cache } from 'next/cache'

import { getPayload } from '../payload/getPayloadHMR'
import { normalizePhoneE164, formatPhoneDisplay } from './phone-helpers'

export { normalizePhoneE164, formatPhoneDisplay, isValidFrenchPhone } from './phone-helpers'

export interface VeilleContact {
  phoneE164: string
  phoneDisplay: string
  email: string
}

export const getVeilleObsequesContact = unstable_cache(
  async (): Promise<VeilleContact> => {
    const payload = await getPayload()
    const doc = (await payload.findGlobal({
      slug: 'contacts-urgence' as never,
      depth: 0,
    })) as { veilleObseques?: string; email?: string }

    const rawPhone =
      typeof doc.veilleObseques === 'string' && doc.veilleObseques.trim().length > 0
        ? doc.veilleObseques
        : '+33608938107'

    const phoneE164 = normalizePhoneE164(rawPhone)
    const phoneDisplay = formatPhoneDisplay(phoneE164)
    const email =
      typeof doc.email === 'string' && doc.email.includes('@')
        ? doc.email
        : 'contact@nimes-sud.catholique.fr'

    return { phoneE164, phoneDisplay, email }
  },
  ['contacts-urgence'],
  { tags: ['contacts-urgence'], revalidate: 3600 },
)
