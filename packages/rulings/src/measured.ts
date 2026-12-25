import { check } from './check.ts'
import { interviewAll } from './interview.ts'
import { callWasRight, type Measured, type OfficialRuling } from './types.ts'

export function measure(rulings: OfficialRuling[]): Measured {
  const checked = rulings.map(check).filter((c) => c.agrees !== null)
  const wrong = checked.filter((c) => !callWasRight(c.ruling))
  const full = interviewAll(rulings, 4)
  return {
    checked: checked.length,
    agrees: checked.filter((c) => c.agrees).length,
    wrong: wrong.length,
    found: wrong.filter((c) => c.agrees).length,
    withoutAsking: interviewAll(rulings, 0).agree,
    asking: full.agree,
    questions: Math.round(full.questions * 10) / 10,
  }
}
