import { describe, expect, it } from 'vitest'
import { evaluate, nextQuestion, review, type Belief } from '../src/index.ts'

const trip: Belief = { action: { challenge: 1 }, contact: { clear: 1 }, impact: { yes: 1 }, ballFirst: { no: 1 }, manner: { careless: 1 }, origin: { offender: 1 }, chance: { none: 1 }, place: { area: 1 } }

describe('review', () => {
  it('puts a missed clear penalty at the top of the scale', () => {
    const r = review(evaluate(trip), { restart: 'playOn' })
    expect(r).toMatchObject({ level: 10, band: 'red', reviewable: true })
  })
  it('puts the right call at the bottom', () => {
    expect(review(evaluate(trip), { restart: 'penalty' })).toMatchObject({ level: 1, band: 'green' })
  })
  it('stays in the middle when it depends on one fact', () => {
    const v = evaluate({ ...trip, impact: { yes: 0.5, no: 0.5 } })
    expect(review(v, { restart: 'penalty' })).toMatchObject({ band: 'orange' })
    expect(nextQuestion(v, ['impact', 'place'])?.fact).toBe('impact')
  })
  it('does not send a midfield free kick to the VAR', () => {
    expect(review(evaluate({ ...trip, place: { outside: 1 } }), { restart: 'playOn' }).reviewable).toBe(false)
  })
  it('needs a call to compare with', () => {
    expect(() => review(evaluate(trip), {})).toThrow(TypeError)
  })
  it('asks nothing when no answer would help', () => {
    expect(nextQuestion(evaluate(trip), ['impact', 'place'])).toBeNull()
  })
})
