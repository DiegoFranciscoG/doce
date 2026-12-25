import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { CATALOG, type Competition, type CompetitionFile } from '../src/index.ts'

const data = new URL('../data/', import.meta.url)
const index = JSON.parse(readFileSync(new URL('competitions.json', data), 'utf8')) as Competition[]
const load = (id: string) => JSON.parse(readFileSync(new URL(`fixtures/${id}.json`, data), 'utf8')) as CompetitionFile

test('every competition of the catalogue has data with its source and its date', () => {
  expect(index.map((c) => c.id)).toEqual(CATALOG.map((c) => c.id))
  for (const c of index) {
    expect(c.teams.length, c.id).toBeGreaterThanOrEqual(10)
    expect(c.source, c.id).toMatch(/^https:\/\/github\.com\/openfootball\//)
    expect(c.sourceDate, c.id).toMatch(/^20\d\d-\d\d-\d\d$/)
  }
})

test.each([['es.1', 20], ['eng.1', 20], ['de.1', 18], ['fr.1', 18], ['it.1', 20]])('%s has a full league of %i teams', (id, count) => {
  const c = load(id)
  expect(c.teams).toHaveLength(count)
  expect(c.fixtures).toHaveLength(count * (count - 1))
})

test('no team name carries leftovers of the text file', () => {
  for (const c of index) for (const t of c.teams) expect(t, `${c.id}: ${t}`).not.toMatch(/\d-\d|pen\.|a\.e\.t|@|#|\s{2}/)
})
