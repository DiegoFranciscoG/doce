import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { CompetitionFile } from '@doce/competitions'
import { callWasRight, check, interviewAll, officialPrior, parsePremier, PREMIER_CLUBS } from '../src/index.ts'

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

test('the rulebook agrees with the panel in 232 of the 234 plays that come with facts', () => {
  const checked = rulings.map(check).filter((c) => c.agrees !== null)
  expect(checked).toHaveLength(234)
  expect(checked.filter((c) => c.agrees)).toHaveLength(232)
})

test('it finds 32 of the 33 calls the panel considered wrong', () => {
  const wrong = rulings.map(check).filter((c) => c.agrees !== null && !callWasRight(c.ruling))
  expect(wrong).toHaveLength(33)
  expect(wrong.filter((c) => c.agrees)).toHaveLength(32)
})

test('the starting odds come from the same plays', () => {
  const { belief, count } = officialPrior(rulings)
  expect(count).toBe(234)
  expect(belief.contact!.clear).toBeGreaterThan(belief.contact!.light!)
})

test('a line that cannot be trusted stops the reading', () => {
  expect(() => parsePremier('15|FUL|BRE|2:20')).toThrow(/expected 15/)
  expect(() => parsePremier('15|FUL|BRE|2:20|PN|entrada|A|B|4|0|N|5|0|leve|x')).toThrow(/five members/)
})

test('with the place, the kind of play and at most four more answers it reaches the same 232', () => {
  const { agree, total, questions } = interviewAll(rulings, 4)
  expect([agree, total]).toEqual([232, 234])
  expect(questions).toBeLessThan(3)
})
