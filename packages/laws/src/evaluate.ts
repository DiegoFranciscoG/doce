import { apply, GUIDANCE, type Card, type Guidance, type Restart, type Ruling } from './apply.ts'
import { DEFAULTS, distribution, FACTS, RELEVANT, type Belief, type FactName, type FactValue, type World } from './facts.ts'
import type { ReferenceId } from './references.ts'

export interface Option {
  restart: Restart
  card: Card
  against: Ruling['against']
  probability: number
  references: ReferenceId[]
}

export interface Swing {
  fact: FactName
  /** How much of the doubt goes away on average once this fact is known, from 0 to 1. */
  weight: number
  /** Most likely option for each value of the fact. */
  outcomes: { value: string; probability: number; best: Option }[]
}

export interface Verdict {
  options: Option[]
  best: Option
  /** Facts that still move the decision, the one that matters most first. */
  swings: Swing[]
  /** 0 when only one option is left, 1 when all of them are equally likely. */
  doubt: number
}

interface Weighted {
  world: World
  weight: number
  ruling: Ruling
}

const key = (r: { restart: Restart; card: Card; against: Ruling['against'] }) => `${r.restart}|${r.card}|${r.against ?? ''}`

function* worlds(belief: Belief): Generator<{ world: World; weight: number }> {
  const actions = distribution('action', belief)
  const base = {} as Record<FactName, string>
  for (const name of Object.keys(FACTS) as FactName[]) base[name] = DEFAULTS[name] ?? FACTS[name][0]

  for (const action of FACTS.action) {
    if (actions[action] === 0) continue
    const names = RELEVANT[action]
    const options = names.map((name) =>
      Object.entries(distribution(name, belief) as Record<string, number>).filter(([, p]) => p > 0),
    )
    const pick = new Array<number>(names.length).fill(0)
    for (;;) {
      const world = { ...base, action } as unknown as Record<FactName, string>
      let weight = actions[action]
      for (let i = 0; i < names.length; i++) {
        const [value, p] = options[i]![pick[i]!]!
        world[names[i]!] = value
        weight *= p
      }
      yield { world: world as unknown as World, weight }
      let i = names.length - 1
      while (i >= 0 && ++pick[i]! === options[i]!.length) pick[i--] = 0
      if (i < 0) break
    }
  }
}

function group(items: Weighted[]): Option[] {
  const total = items.reduce((s, i) => s + i.weight, 0)
  const found = new Map<string, Option & { refs: Map<ReferenceId, number> }>()
  for (const { ruling, weight } of items) {
    const k = key(ruling)
    let o = found.get(k)
    if (!o) {
      o = { restart: ruling.restart, card: ruling.card, against: ruling.against, probability: 0, references: [], refs: new Map() }
      found.set(k, o)
    }
    o.probability += weight / total
    for (const r of ruling.references) o.refs.set(r, (o.refs.get(r) ?? 0) + weight / total)
  }
  return [...found.values()]
    .sort((a, b) => b.probability - a.probability)
    .map(({ refs, ...o }) => ({
      ...o,
      references: [...refs].filter(([, p]) => p >= o.probability * 0.25).sort((a, b) => b[1] - a[1]).map(([id]) => id),
    }))
}

function entropy(options: Option[]): number {
  return options.reduce((h, o) => (o.probability > 0 ? h - o.probability * Math.log2(o.probability) : h), 0)
}

/** Applies the Laws to every world compatible with what is known and adds up the results. */
export function evaluate(belief: Belief, guidance: Guidance = GUIDANCE.ifab): Verdict {
  const items: Weighted[] = []
  for (const { world, weight } of worlds(belief)) items.push({ world, weight, ruling: apply(world, guidance) })

  const options = group(items)
  const h = entropy(options)

  // The same sum as above, split by the values of each fact. Adding numbers by position keeps it quick: it runs on phones.
  const place = new Map(options.map((o, i) => [key(o), i]))
  const at = items.map((i) => place.get(key(i.ruling))!)
  const swings: Swing[] = []
  for (const name of Object.keys(FACTS) as FactName[]) {
    const open = Object.entries(distribution(name, belief) as Record<string, number>).filter(([, w]) => w > 0)
    if (open.length < 2) continue
    const sums = new Map(open.map(([value]) => [value, new Float64Array(options.length)]))
    for (let i = 0; i < items.length; i++) {
      const row = sums.get(items[i]!.world[name])
      if (row) row[at[i]!]! += items[i]!.weight
    }
    const outcomes: Swing['outcomes'] = []
    let left = 0
    for (const [value, row] of sums) {
      const w = row.reduce((s, v) => s + v, 0)
      if (w <= 0) continue
      let top = 0
      for (let i = 0; i < row.length; i++) {
        const p = row[i]! / w
        if (p > 0) left -= w * p * Math.log2(p)
        if (row[i]! > row[top]!) top = i
      }
      outcomes.push({ value, probability: w, best: { ...options[top]!, probability: row[top]! / w } })
    }
    const gain = h - left
    if (gain > 1e-6) swings.push({ fact: name, weight: h > 0 ? gain / h : 0, outcomes })
  }
  swings.sort((a, b) => b.weight - a.weight)

  return { options, best: options[0]!, swings, doubt: options.length > 1 ? h / Math.log2(options.length) : 0 }
}

/** What the referee gave on the pitch. A field left out was not seen or not reported. */
export interface Call {
  restart?: Restart
  card?: Card
}

export type Band = 'green' | 'orange' | 'red'

export interface Review {
  /** Probability that the call matches the Laws, given what is known. */
  right: number
  /** 1 to 10, the scale the Spanish referees' committee publishes for VAR. */
  level: number
  band: Band
  /** Only penalties, straight reds and second yellows can be reviewed, besides goals. */
  reviewable: boolean
}

/** Compares the call with the verdict and places the difference on the 1 to 10 scale. */
export function review(verdict: Verdict, call: Call): Review {
  if (call.restart === undefined && call.card === undefined) throw new TypeError('The call has neither a restart nor a card')
  let right = 0
  for (const o of verdict.options) {
    // A free kick for either side is the same call here: what matters is whether it was a penalty, a free kick or nothing.
    const sameRestart = call.restart === undefined || o.restart === call.restart
    const sameCard = call.card === undefined || o.card === call.card
    if (sameRestart && sameCard) right += o.probability
  }
  right = Math.min(1, Math.max(0, right))
  const level = Math.min(10, Math.max(1, Math.round(1 + 9 * (1 - right))))
  const wantsPenalty = verdict.options.some((o) => o.restart === 'penalty' && o.probability > 0.05)
  const wantsRed = verdict.options.some((o) => o.card === 'red' && o.probability > 0.05)
  return {
    right,
    level,
    band: level <= 3 ? 'green' : level <= 8 ? 'orange' : 'red',
    reviewable: call.restart === 'penalty' || call.card === 'red' || wantsPenalty || wantsRed,
  }
}

/** The next fact worth asking the person about, or null when nothing they can answer would change the result. */
export function nextQuestion(verdict: Verdict, answerable: readonly FactName[]): Swing | null {
  return verdict.swings.find((s) => s.weight >= 0.05 && answerable.includes(s.fact)) ?? null
}

export type { FactName, FactValue }
