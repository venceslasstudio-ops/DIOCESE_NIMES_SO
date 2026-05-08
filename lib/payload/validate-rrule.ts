/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unsafe-call */
import * as rrulePkg from 'rrule'

export function validateRruleString(str: string): boolean {
  try {
    // Handling different export styles of rrule
    const RRuleClass = (rrulePkg as any).RRule ?? rrulePkg
    RRuleClass.fromString(`RRULE:${str}`)
    return true
  } catch {
    return false
  }
}
