import { evaluate, GUIDANCE, type Option } from '@doce/laws'
import { toBelief } from './belief.ts'
import { callWasRight, type CallKind, type OfficialRuling } from './types.ts'

export const NEEDS: Record<CallKind, (o: Option) => boolean> = {
  penaltyGiven: (o) => o.restart === 'penalty',
  penaltyNotGiven: (o) => o.restart !== 'penalty',
  redGiven: (o) => o.card === 'red',
  redNotGiven: (o) => o.card !== 'red',
  secondYellow: (o) => o.card === 'red',
  goalGiven: (o) => o.restart === 'playOn',
  goalDisallowed: (o) => o.restart !== 'playOn',
}

export interface Check {
  ruling: OfficialRuling
  /** Probability our reading of the Laws gives to the referee's call, or null without facts. */
  right: number | null
  agrees: boolean | null
}

/** Does the program say the same as the panel about the referee's call? */
export function check(ruling: OfficialRuling): Check {
  const belief = toBelief(ruling)
  if (!belief) return { ruling, right: null, agrees: null }
  const v = evaluate(belief, GUIDANCE.premier)
  const right = v.options.filter(NEEDS[ruling.call]).reduce((s, o) => s + o.probability, 0)
  return { ruling, right, agrees: right > 0.5 === callWasRight(ruling) }
}
