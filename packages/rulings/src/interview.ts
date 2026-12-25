import { evaluate, GUIDANCE, nextQuestion, type Belief, type FactName, type Guidance } from '@doce/laws'
import { toBelief } from './belief.ts'
import { NEEDS } from './check.ts'
import { officialPrior } from './prior.ts'
import { callWasRight, type OfficialRuling } from './types.ts'

/** Facts a person can see in a video. The place goes first because it decides whether there can be a penalty at all. */
export const ASKABLE: FactName[] = ['action', 'contact', 'ballFirst', 'manner', 'origin', 'impact', 'playingBall', 'chance', 'arm', 'deflection', 'avoidable', 'deliberate', 'scored', 'side', 'booked']

export interface Interview {
  asked: FactName[]
  right: number
  agrees: boolean
}

/**
 * Plays the part of a person who saw the play like the panel did: starts from the usual odds and answers what the program asks,
 * at most `most` questions after the first two.
 */
export function interview(ruling: OfficialRuling, prior: Belief, most: number, guidance: Guidance = GUIDANCE.premier): Interview | null {
  const truth = toBelief(ruling)
  if (!truth) return null
  const answer = (name: FactName, belief: Belief): Belief => ({ ...belief, [name]: truth[name] ?? belief[name] })
  // Always asked: where it was, and what kind of play. Everything else depends on the answers.
  let belief = answer('side', answer('action', answer('place', prior)))
  belief = answer('booked', belief)
  const asked: FactName[] = []
  while (asked.length < most) {
    const q = nextQuestion(evaluate(belief, guidance), ASKABLE.filter((n) => !asked.includes(n) && truth[n] !== undefined))
    if (!q) break
    asked.push(q.fact)
    belief = answer(q.fact, belief)
  }
  const right = evaluate(belief, guidance).options.filter(NEEDS[ruling.call]).reduce((s, o) => s + o.probability, 0)
  return { asked, right, agrees: right > 0.5 === callWasRight(ruling) }
}

/** Repeats the interview for every ruling. The starting odds never include the round being asked about. */
export function interviewAll(rulings: OfficialRuling[], most: number): { total: number; agree: number; questions: number } {
  let total = 0
  let agree = 0
  let questions = 0
  for (const round of new Set(rulings.map((r) => r.round))) {
    const { belief } = officialPrior(rulings.filter((r) => r.round !== round))
    for (const r of rulings.filter((x) => x.round === round)) {
      const i = interview(r, belief, most)
      if (!i) continue
      total++
      questions += i.asked.length
      if (i.agrees) agree++
    }
  }
  return { total, agree, questions: total === 0 ? 0 : questions / total }
}
