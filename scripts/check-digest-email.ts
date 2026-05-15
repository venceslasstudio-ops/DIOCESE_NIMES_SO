import { render } from '@react-email/render'
import { createElement } from 'react'

import DigestWeekEmail from '../emails/digest-week'
import { goldenDigestRecipient, goldenDigestSnapshot } from '../tests/fixtures/digest'

const html = await render(
  createElement(DigestWeekEmail, {
    snapshot: goldenDigestSnapshot,
    recipient: goldenDigestRecipient,
  }),
)

const bytes = Buffer.byteLength(html, 'utf8')
if (bytes >= 102 * 1024) {
  throw new Error(`Digest email HTML too large: ${bytes.toString()} bytes`)
}
if (!html.includes('Adresse postale') || !html.includes('/api/digest/unsubscribe')) {
  throw new Error('Digest email footer is incomplete')
}

console.log(`Digest email render OK (${bytes.toString()} bytes)`)
