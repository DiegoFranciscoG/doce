import { expect, test } from 'vitest'
import { parseFixtures } from '../src/index.ts'

test('reads the "home v away" form and carries the date and the round', () => {
  const { title, declared, matches } = parseFixtures(
    `= English Premier League 2026/27

# Teams      20

▪ Matchday 1
  Fri Aug 21 2026
    20:00  Arsenal FC              v Coventry City FC         3-0 (2-0)
  Sat Aug 22
    15:00  Ipswich Town FC         v Sunderland AFC           2-1 (1-1)
           Nottingham Forest FC    v Leeds United FC
▪ Matchday 20
  Sat Jan 2
    15:00  Brighton & Hove Albion FC v Aston Villa FC`,
    2026,
  )
  expect(title).toBe('English Premier League 2026/27')
  expect(declared).toBe(20)
  expect(matches).toEqual([
    { date: '2026-08-21', round: 'Matchday 1', home: 'Arsenal FC', away: 'Coventry City FC', score: [3, 0] },
    { date: '2026-08-22', round: 'Matchday 1', home: 'Ipswich Town FC', away: 'Sunderland AFC', score: [2, 1] },
    { date: '2026-08-22', round: 'Matchday 1', home: 'Nottingham Forest FC', away: 'Leeds United FC', score: null },
    { date: '2027-01-02', round: 'Matchday 20', home: 'Brighton & Hove Albion FC', away: 'Aston Villa FC', score: null },
  ])
})

test('reads the form with the score in the middle, with scorers, venues and shoot-outs', () => {
  const { matches } = parseFixtures(
    `▪ Round of 32
Mon Jun 29 2026
  (74) 16:30 UTC-4  Germany 1-1 a.e.t. (1-1, 0-1), 3-4 pen. Paraguay   @ Boston (Foxborough)      ## 1E v 3A/B/C/D/F
                      (Kai Havertz 54'; Julio Enciso 42')
  (76) 12:00 UTC-5  Brazil 2-1 (0-1) Japan   @ Houston   ## 1C v 2F`,
    2026,
  )
  expect(matches.map((m) => [m.home, m.score, m.away])).toEqual([
    ['Germany', [1, 1], 'Paraguay'],
    ['Brazil', [2, 1], 'Japan'],
  ])
})

test('keeps the match score when a tie ends on penalties', () => {
  const { matches } = parseFixtures(
    `Tue Feb 10 2026
    21:30  Deportivo Táchira FC (VEN) v Club The Strongest (BOL)  5-3 pen. (1-0, 1-0)`,
    2026,
  )
  expect(matches[0]).toMatchObject({ home: 'Deportivo Táchira FC (VEN)', away: 'Club The Strongest (BOL)', score: [1, 0] })
})
