/** Facts the Laws of the Game ask about. Each one is a small closed list, so every combination can be tried. */
export const FACTS = {
  /** What the possible offender did. */
  action: ['challenge', 'hold', 'push', 'arm', 'violence', 'handball', 'simulation', 'none'],
  /** How much the players touched each other. */
  contact: ['no', 'light', 'clear'],
  /** The contact stops the opponent from playing on, or brings them down. */
  impact: ['yes', 'no'],
  /** The offender reached the ball before the opponent. */
  ballFirst: ['yes', 'no'],
  /** Law 12 wording for the manner of the challenge. */
  manner: ['fair', 'careless', 'reckless', 'excessive'],
  /** Who created the contact. */
  origin: ['offender', 'both', 'opponent'],
  /** The offender was trying to play the ball. Decides the card when a penalty is given. */
  playingBall: ['yes', 'no'],
  /** Inside or outside the penalty area of the offender. */
  place: ['area', 'outside'],
  side: ['defending', 'attacking'],
  /** What the offence took away. */
  chance: ['none', 'promising', 'obvious'],
  arm: ['shoulder', 'tucked', 'natural', 'away', 'unnatural'],
  deliberate: ['yes', 'no'],
  /** The ball came off something before the arm. */
  deflection: ['none', 'slight', 'clear'],
  /** The defender had time and distance to move the arm. */
  avoidable: ['yes', 'no'],
  /** The player who handled it scored straight away. */
  scored: ['yes', 'no'],
  goalkeeper: ['yes', 'no'],
  booked: ['yes', 'no'],
  live: ['yes', 'no'],
} as const

export type FactName = keyof typeof FACTS
export type FactValue<K extends FactName> = (typeof FACTS)[K][number]
export type World = { [K in FactName]: FactValue<K> }

/** What is known: a weight for each value. A missing fact means nobody has seen it. */
export type Belief = { [K in FactName]?: Partial<Record<FactValue<K>, number>> }

/** Value used when a fact was not reported and is not worth asking about. */
export const DEFAULTS: { [K in FactName]?: FactValue<K> } = {
  side: 'defending',
  goalkeeper: 'no',
  booked: 'no',
  live: 'yes',
  scored: 'no',
}

/** Facts that can change the outcome of each action. The rest are ignored, which keeps the list of worlds short. */
export const RELEVANT: Record<FactValue<'action'>, FactName[]> = {
  challenge: ['contact', 'impact', 'ballFirst', 'manner', 'origin', 'playingBall', 'place', 'side', 'chance', 'booked', 'live'],
  hold: ['contact', 'impact', 'origin', 'place', 'side', 'chance', 'booked', 'live'],
  push: ['contact', 'impact', 'origin', 'place', 'side', 'chance', 'booked', 'live'],
  arm: ['contact', 'manner', 'origin', 'place', 'side', 'booked', 'live'],
  violence: ['contact', 'manner', 'place', 'side', 'booked', 'live'],
  handball: ['arm', 'deliberate', 'deflection', 'avoidable', 'scored', 'goalkeeper', 'place', 'side', 'chance', 'booked', 'live'],
  simulation: ['booked', 'live'],
  none: [],
}

export function known<K extends FactName>(value: FactValue<K>): Partial<Record<FactValue<K>, number>> {
  return { [value]: 1 } as Partial<Record<FactValue<K>, number>>
}

/** Turns partial weights into a distribution that sums to one, over every value of the fact. */
export function distribution<K extends FactName>(name: K, belief: Belief): Record<FactValue<K>, number> {
  const values = FACTS[name] as readonly FactValue<K>[]
  const given = belief[name] as Partial<Record<FactValue<K>, number>> | undefined
  const out = {} as Record<FactValue<K>, number>
  if (!given || Object.keys(given).length === 0) {
    const fallback = DEFAULTS[name] as FactValue<K> | undefined
    for (const v of values) out[v] = fallback === undefined ? 1 / values.length : v === fallback ? 1 : 0
    return out
  }
  let sum = 0
  for (const v of values) {
    const w = Math.max(0, given[v] ?? 0)
    out[v] = w
    sum += w
  }
  if (sum <= 0) throw new RangeError(`The weights of "${name}" add up to zero`)
  for (const v of values) out[v] /= sum
  return out
}
