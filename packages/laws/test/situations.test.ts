import { describe, expect, it } from 'vitest'
import { evaluate, GUIDANCE, known, type Belief, type FactName } from '../src/index.ts'
import { SITUATIONS } from '../src/situations.ts'

const belief = (facts: object): Belief =>
  Object.fromEntries(Object.entries(facts).map(([k, v]) => [k, known(v as never)])) as Belief

describe('handbook of the Spanish federation, 2026/27', () => {
  it.each(SITUATIONS.map((s) => [s.code, s] as const))('%s', (_, s) => {
    const v = evaluate(belief(s.facts), GUIDANCE.rfef)
    if (s.expect.restart) expect(v.best.restart).toBe(s.expect.restart)
    if (s.expect.card) expect(v.best.card).toBe(s.expect.card)
    // Everything the handbook describes is enough to decide: whatever is left open cannot move the answer much.
    expect(v.best.probability).toBeGreaterThan(0.99)
  })

  it('has every code once', () => {
    expect(new Set(SITUATIONS.map((s) => s.code)).size).toBe(SITUATIONS.length)
    expect(SITUATIONS).toHaveLength(117)
  })
})

describe('evaluate', () => {
  it('spreads the doubt instead of picking a side', () => {
    const v = evaluate({ action: { challenge: 1 }, contact: { clear: 1 }, impact: { yes: 1 }, manner: { careless: 1 }, origin: { offender: 1 }, chance: { none: 1 } })
    expect(v.options).toHaveLength(2)
    expect(v.options.map((o) => o.restart).sort()).toEqual(['directFreeKick', 'penalty'])
    expect(v.swings[0]?.fact).toBe('place')
    expect(v.doubt).toBeCloseTo(1)
  })

  it('probabilities add up to one', () => {
    const v = evaluate({ action: { challenge: 0.6, simulation: 0.3, none: 0.1 }, place: { area: 1 } })
    expect(v.options.reduce((s, o) => s + o.probability, 0)).toBeCloseTo(1)
  })

  it('knows that Spain and England read a deflection differently', () => {
    const facts: Belief = belief({ action: 'handball', arm: 'unnatural', deflection: 'clear', deliberate: 'no', place: 'area', chance: 'none' } satisfies Partial<Record<FactName, string>>)
    expect(evaluate(facts, GUIDANCE.rfef).best.restart).toBe('penalty')
    expect(evaluate(facts, GUIDANCE.premier).best.restart).toBe('playOn')
  })

  it('turns a second yellow into a red', () => {
    const v = evaluate(belief({ action: 'challenge', contact: 'clear', impact: 'yes', manner: 'reckless', origin: 'offender', ballFirst: 'no', place: 'outside', chance: 'none', booked: 'yes' }))
    expect(v.best.card).toBe('red')
    expect(v.best.references).toContain('second')
  })

  it('refuses weights that cannot be read', () => {
    expect(() => evaluate({ place: { area: 0, outside: 0 } })).toThrow(RangeError)
  })
})
