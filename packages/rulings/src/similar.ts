import { distribution, RELEVANT, type Belief, type FactName, type FactValue } from '@doce/laws'
import { toBelief } from './belief.ts'
import type { OfficialRuling } from './types.ts'

const WEIGHT: Partial<Record<FactName, number>> = { place: 2, contact: 2, manner: 2, arm: 3, deflection: 2, ballFirst: 1.5, impact: 1, origin: 1, avoidable: 1, chance: 1, side: 1 }

export interface Similar {
  ruling: OfficialRuling
  /** From 0 to 1, the share of the facts that match. */
  likeness: number
}

/** Real plays with the closest facts, so a person can see what the panel said about something like theirs. */
export function similar(rulings: OfficialRuling[], belief: Belief, count = 3): Similar[] {
  const actions = distribution('action', belief)
  const action = (Object.keys(actions) as FactValue<'action'>[]).reduce((m, a) => (actions[a] > actions[m] ? a : m))
  const names = RELEVANT[action].filter((n) => WEIGHT[n] !== undefined && belief[n])
  const out: Similar[] = []
  for (const ruling of rulings) {
    const other = toBelief(ruling)
    if (!other || (other.action as Record<string, number>)[action] !== 1) continue
    let sum = 0
    let all = 0
    for (const n of names) {
      if (!other[n]) continue
      const p = distribution(n, belief) as Record<string, number>
      const q = distribution(n, other) as Record<string, number>
      const w = WEIGHT[n]!
      sum += w * Object.keys(p).reduce((s, v) => s + Math.min(p[v]!, q[v]!), 0)
      all += w
    }
    if (all > 0) out.push({ ruling, likeness: sum / all })
  }
  return out.sort((a, b) => b.likeness - a.likeness || Number(b.ruling.round) - Number(a.ruling.round)).slice(0, count)
}
