import { distribution, type Belief, type FactName } from '@doce/laws'
import { toBelief } from './belief.ts'
import type { OfficialRuling } from './types.ts'

type Table = Partial<Record<FactName, Record<string, number>>>

/**
 * How often each fact shows up in plays an official panel had to look at. It is the starting point when only the video is known.
 * Facts about the contact are counted only among plays with clear contact, because without it the rest does not matter.
 */
export function officialPrior(rulings: OfficialRuling[]): { belief: Belief; count: number } {
  const beliefs = rulings.flatMap((r) => toBelief(r) ?? [])
  const table: Table = {}
  const add = (list: Belief[], ...names: FactName[]) => {
    for (const name of names) {
      const row: Record<string, number> = {}
      // One made-up play per value keeps rare facts possible.
      let seen = 0
      for (const b of list) {
        if (!b[name]) continue
        seen++
        for (const [v, p] of Object.entries(distribution(name, b) as Record<string, number>)) row[v] = (row[v] ?? 0) + p
      }
      if (seen === 0) continue
      const values = Object.keys(row)
      for (const v of values) row[v] = Math.round(((row[v]! + 0.5) / (seen + 0.5 * values.length)) * 1000) / 1000
      table[name] = row
    }
  }
  const only = (list: Belief[], name: FactName, value: string) => list.filter((b) => b[name] && ((distribution(name, b) as Record<string, number>)[value] ?? 0) > 0.5)
  add(beliefs, 'action', 'chance')
  add(beliefs, 'contact')
  const clear = only(beliefs, 'contact', 'clear')
  add(clear, 'impact', 'origin', 'manner', 'ballFirst')
  add(only(beliefs, 'action', 'handball'), 'arm', 'deflection', 'avoidable', 'deliberate')
  return { belief: table as Belief, count: beliefs.length }
}
