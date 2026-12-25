import { apart, type Lab } from './colour.ts'
import type { Snapshot } from './incident.ts'
import { height } from './types.ts'

/** One of the main clothing colours of a clip and the share of people who wear it. */
export interface Kit {
  colour: Lab
  share: number
}

export type Likeness = 'same' | 'unsure' | 'different'

const KITS = 3
/** Between both limits the colours do not settle it. They were set on 14 public clips: see docs/precision.md. */
const SAME = 10
const DIFFERENT = 20

function middle(list: Lab[]): Lab {
  const at = (k: 0 | 1 | 2) => list.map((p) => p[k]).sort((a, b) => a - b)[list.length >> 1]!
  return [at(0), at(1), at(2)]
}

/** The clothing colours seen in a clip: both teams and whoever else shows up a lot. */
export function kits(snaps: Snapshot[]): Kit[] {
  const list = snaps.filter((_, i) => i % 3 === 0).flatMap((s) => s.players.flatMap((p) => (p.shirt && height(p) > 22 ? [p.shirt] : [])))
  if (list.length < KITS * 4) return []
  const cost = (c: Lab) => list.reduce((sum, p) => sum + Math.min(40, apart(c, p)), 0)
  let centres: Lab[] = [list.reduce((best, p) => (cost(p) < cost(best) ? p : best))]
  while (centres.length < KITS) {
    const far = list.map((p) => ({ p, d: Math.min(...centres.map((c) => apart(c, p))) })).sort((a, b) => a.d - b.d)
    // Not the farthest one, which is often a wrong reading.
    centres.push(far[Math.floor(far.length * 0.92)]!.p)
  }
  let groups: Lab[][] = []
  for (let round = 0; round < 8; round++) {
    groups = centres.map(() => [])
    for (const p of list) groups[centres.reduce((m, c, i) => (apart(c, p) < apart(centres[m]!, p) ? i : m), 0)]!.push(p)
    centres = centres.map((c, i) => (groups[i]!.length > 0 ? middle(groups[i]!) : c))
  }
  return centres.map((colour, i) => ({ colour, share: groups[i]!.length / list.length })).sort((a, b) => b.share - a.share)
}

/** How far apart the clothing of two clips is. The same match filmed by two cameras gives a low number. */
export function kitDistance(a: Kit[], b: Kit[]): number {
  const oneWay = (x: Kit[], y: Kit[]) => x.reduce((s, k) => s + k.share * Math.min(...y.map((o) => apart(k.colour, o.colour))), 0)
  return a.length === 0 || b.length === 0 ? Number.NaN : (oneWay(a, b) + oneWay(b, a)) / 2
}

/** Whether two files may show the same match. Colours can rule a video out; only a person can confirm it is the same play. */
export function sameMatch(a: Kit[], b: Kit[]): Likeness {
  const d = kitDistance(a, b)
  return d <= SAME ? 'same' : d >= DIFFERENT ? 'different' : 'unsure'
}
