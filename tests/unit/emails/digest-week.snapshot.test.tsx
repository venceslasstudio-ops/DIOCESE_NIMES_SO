import { render } from '@react-email/render'
import { describe, expect, it } from 'vitest'
import { createElement } from 'react'

import DigestWeekEmail from '@/emails/digest-week'
import { goldenDigestRecipient, goldenDigestSnapshot } from '@/tests/fixtures/digest'

describe('DigestWeekEmail snapshot', () => {
  it('rend un HTML stable pour la fixture goldenSnapshot', async () => {
    const html = await render(
      createElement(DigestWeekEmail, {
        snapshot: goldenDigestSnapshot,
        recipient: goldenDigestRecipient,
      }),
    )

    expect(html).toContain('Adresse postale')
    expect(Buffer.byteLength(html, 'utf8')).toBeLessThan(102 * 1024)
    expect(html).toMatchSnapshot()
  })
})
