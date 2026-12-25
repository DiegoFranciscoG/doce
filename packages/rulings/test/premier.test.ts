import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { CompetitionFile } from '@doce/competitions'
import { callWasRight, check, interviewAll, measure, officialPrior, parsePremier, PREMIER_CLUBS, type RulingsFile } from '../src/index.ts'

const rulings = parsePremier(readFileSync(new URL('../data/premier-2026-27.psv', import.meta.url), 'utf8'))

test('every ruling belongs to a match that is in the calendar of that round', () => {
  const league = JSON.parse(readFileSync(new URL('../../competitions/data/fixtures/eng.1.json', import.meta.url), 'utf8')) as CompetitionFile
  const calendar = new Set(league.fixtures.map((m) => `${m.round}|${m.home}|${m.away}`))
  const missing = rulings.filter((r) => !calendar.has(`Matchday ${r.round}|${PREMIER_CLUBS[r.home]}|${PREMIER_CLUBS[r.away]}`))
  expect(missing.map((r) => `${r.round} ${r.home}-${r.away}`)).toEqual([])
})

test('ids are unique', () => {
  expect(new Set(rulings.map((r) => r.id)).size).toBe(rulings.length)
})

test('the rulebook agrees with the panel in 312 of the 314 plays that come with facts', () => {
  expect(measure(rulings)).toMatchObject({ checked: 314, agrees: 312, wrong: 42, found: 41, asking: 312 })
})

test('it had already been finished when rounds 1, 2, 4 and 5 were added, and it agrees in all of them', () => {
  const later = rulings.filter((r) => ['1', '2', '4', '5'].includes(r.round)).map(check).filter((c) => c.agrees !== null)
  expect(later).toHaveLength(80)
  expect(later.filter((c) => !c.agrees).map((c) => c.ruling.id)).toEqual([])
  expect(later.filter((c) => !callWasRight(c.ruling))).toHaveLength(9)
})

test('the published file is the one these rulings give', () => {
  const file = JSON.parse(readFileSync(new URL('../data/rulings.json', import.meta.url), 'utf8')) as RulingsFile
  expect(file.rulings).toEqual(rulings)
  expect(file.measured).toEqual(measure(rulings))
})

test('the starting odds come from the same plays', () => {
  const { belief, count } = officialPrior(rulings)
  expect(count).toBe(314)
  expect(belief.contact!.clear).toBeGreaterThan(belief.contact!.light!)
})

test('a line that cannot be trusted stops the reading', () => {
  expect(() => parsePremier('15|FUL|BRE|2:20')).toThrow(/expected 15/)
  expect(() => parsePremier('15|FUL|BRE|2:20|PN|entrada|A|B|4|0|N|5|0|leve|x')).toThrow(/five members/)
})

test('with the place, the kind of play and at most four more answers it reaches the same 312', () => {
  const { agree, total, questions } = interviewAll(rulings, 4)
  expect([agree, total]).toEqual([312, 314])
  expect(questions).toBeLessThan(3)
})
