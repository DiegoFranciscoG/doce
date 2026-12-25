import { evaluate, GUIDANCE, nextQuestion, type Belief, type Call, type FactName, type Guidance, type GuidanceId, type Verdict } from '@doce/laws'
import { ASKABLE } from '@doce/rulings'

export type Facts = Partial<Record<FactName, string>>
/** A question that was left unanswered on purpose. */
export const UNSEEN = '?'

/** Questions after the first two. With four, the rulebook agrees with the official panel as often as with every fact known. */
export const MOST = 4
const FIRST: FactName[] = ['place', 'action']

export interface Flow {
  /** In the order they were or will be asked. The last one may be waiting for an answer. */
  questions: FactName[]
  /** True when no further answer would change the decision, or enough have been asked. */
  done: boolean
  verdict: Verdict
}

/** What is known: starting odds, then what the video suggests, then what the person said, each one over the previous. */
export function believe(prior: Belief, seen: Belief | null, facts: Facts): Belief {
  const settled = Object.fromEntries(Object.entries(facts).filter(([, v]) => v !== UNSEEN).map(([k, v]) => [k, { [v as string]: 1 }])) as Belief
  return { ...prior, ...seen, ...settled }
}

/**
 * Decides what to ask. It walks through the answers again from the start each time, so changing an old answer
 * drops the questions that no longer make sense.
 */
export function plan(prior: Belief, seen: Belief | null, facts: Facts, guidance: Guidance): Flow {
  const asked: FactName[] = []
  let known: Facts = {}
  const look = () => evaluate(believe(prior, seen, known), guidance)
  for (const f of FIRST) {
    asked.push(f)
    if (facts[f] === undefined) return { questions: asked, done: false, verdict: look() }
    known = { ...known, [f]: facts[f] }
  }
  for (let i = 0; i < MOST; i++) {
    const verdict = look()
    const next = nextQuestion(verdict, ASKABLE.filter((n) => !asked.includes(n)))
    if (!next) return { questions: asked, done: true, verdict }
    asked.push(next.fact)
    if (facts[next.fact] === undefined) return { questions: asked, done: false, verdict }
    known = { ...known, [next.fact]: facts[next.fact] }
  }
  return { questions: asked, done: true, verdict: look() }
}

/** The rules of the country where the match was played. Everywhere else, the Laws alone. */
export function guidanceFor(competition: string | null): GuidanceId {
  if (competition === 'eng.1') return 'premier'
  if (competition === 'es.1' || competition === 'es.2') return 'rfef'
  return 'ifab'
}

export const guidanceOf = (id: GuidanceId): Guidance => GUIDANCE[id]

export const hasCall = (c: Call) => c.restart !== undefined || c.card !== undefined
