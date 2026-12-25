import type { World } from './facts.ts'
import type { ReferenceId } from './references.ts'

export type Restart = 'penalty' | 'directFreeKick' | 'indirectFreeKick' | 'playOn'
export type Card = 'none' | 'yellow' | 'red'

/** Competition guidance that changes a decision. Everything else is common to all of them. */
export interface Guidance {
  id: string
  /** A clear deflection excuses an arm in an unnatural position. */
  deflectionExcuses: boolean
  reference: ReferenceId
}

export const GUIDANCE = {
  ifab: { id: 'ifab', deflectionExcuses: false, reference: 'handball' },
  rfef: { id: 'rfef', deflectionExcuses: false, reference: 'deflectionRfef' },
  premier: { id: 'premier', deflectionExcuses: true, reference: 'deflectionPremier' },
} as const satisfies Record<string, Guidance>

export type GuidanceId = keyof typeof GUIDANCE

export interface Ruling {
  restart: Restart
  card: Card
  /** Who restarts: against the team that is defending or against the one attacking. */
  against: 'defending' | 'attacking' | null
  secondYellow: boolean
  references: ReferenceId[]
}

const RANK: Record<Card, number> = { none: 0, yellow: 1, red: 2 }
const worst = (a: Card, b: Card): Card => (RANK[a] >= RANK[b] ? a : b)

function foul(w: World, card: Card, refs: ReferenceId[], tactical: 'challenge' | 'other' | 'handball' | 'skip'): Ruling {
  const against = w.side
  const inArea = w.side === 'defending' && w.place === 'area'
  let final = card

  if (w.side === 'defending' && tactical !== 'skip') {
    // Law 12.4: a penalty already gives the chance back, so an honest attempt on the ball lowers the card one step.
    const softened = inArea && (tactical === 'handball' ? w.deliberate === 'no' : tactical === 'challenge' && w.playingBall === 'yes')
    if (w.chance === 'obvious') {
      final = worst(final, softened ? 'yellow' : 'red')
      refs.push('dogso')
    } else if (w.chance === 'promising') {
      final = worst(final, softened ? 'none' : 'yellow')
      refs.push('spa')
    }
  }

  let restart: Restart = inArea ? 'penalty' : 'directFreeKick'
  if (inArea) refs.push('penalty')
  if (w.live === 'no') {
    restart = 'playOn'
    refs.push('dead')
  }
  return settle(w, { restart, card: final, against, secondYellow: false, references: refs })
}

function settle(w: World, r: Ruling): Ruling {
  if (r.card === 'yellow' && w.booked === 'yes') {
    return { ...r, card: 'red', secondYellow: true, references: [...r.references, 'second'] }
  }
  return r
}

function playOn(...references: ReferenceId[]): Ruling {
  return { restart: 'playOn', card: 'none', against: null, secondYellow: false, references }
}

function challenge(w: World): Ruling {
  if (w.contact === 'no') return playOn('contact')
  if (w.manner === 'excessive') return foul(w, 'red', ['contact', 'excessive'], 'challenge')
  if (w.origin === 'opponent') return playOn('contact')
  if (w.manner === 'reckless') return foul(w, 'yellow', ['contact', 'reckless'], 'challenge')
  if (w.origin === 'both' || w.manner === 'fair' || w.contact === 'light' || w.impact === 'no') return playOn('contact')
  if (w.ballFirst === 'yes') return foul(w, 'none', ['contact', 'careless', 'afterBall'], 'challenge')
  return foul(w, 'none', ['contact', 'careless'], 'challenge')
}

function grab(w: World, ref: ReferenceId): Ruling {
  if (w.contact !== 'clear' || w.impact === 'no' || w.origin !== 'offender') return playOn(ref)
  return foul(w, 'none', [ref], 'other')
}

function armStrike(w: World): Ruling {
  if (w.contact === 'no' || w.origin === 'opponent') return playOn('contact')
  if (w.manner === 'excessive') return foul(w, 'red', ['contact', 'excessive'], 'skip')
  if (w.manner === 'reckless') return foul(w, 'yellow', ['contact', 'reckless'], 'skip')
  if (w.manner === 'careless' && w.contact === 'clear' && w.origin === 'offender') return foul(w, 'none', ['contact', 'careless'], 'skip')
  return playOn('contact')
}

function violence(w: World): Ruling {
  if (w.manner === 'excessive') return foul(w, 'red', ['violent'], 'skip')
  if (w.manner === 'fair' || w.contact === 'light') return playOn('violent')
  return foul(w, 'yellow', ['reckless'], 'skip')
}

function handball(w: World, g: Guidance): Ruling {
  if (w.arm === 'shoulder') return playOn('handballNot')
  if (w.goalkeeper === 'yes' && w.place === 'area' && w.side === 'defending') return playOn('handballNot')
  if (w.deliberate === 'yes') return foul(w, 'none', ['handball'], 'handball')
  if (w.side === 'attacking' && w.scored === 'yes') return foul(w, 'none', ['handballGoal'], 'skip')
  if (w.arm === 'tucked' || w.arm === 'natural') return playOn('handballNot')
  if (w.arm === 'unnatural') {
    if (w.deflection === 'clear' && g.deflectionExcuses) return playOn('handballNot', g.reference)
    const refs: ReferenceId[] = w.deflection === 'clear' ? ['handball', g.reference] : ['handball']
    return foul(w, 'none', [...new Set(refs)], 'handball')
  }
  // Arm away from the body: it depends on whether it could be moved and on what the ball did before.
  if (w.deflection === 'clear') return w.chance === 'none' || g.deflectionExcuses ? playOn('handballNot') : foul(w, 'none', ['handball'], 'handball')
  return w.avoidable === 'yes' ? foul(w, 'none', ['handball'], 'handball') : playOn('handballNot')
}

/** The Laws for one world where every fact is settled. */
export function apply(w: World, guidance: Guidance = GUIDANCE.ifab): Ruling {
  switch (w.action) {
    case 'challenge':
      return challenge(w)
    case 'hold':
      return grab(w, 'hold')
    case 'push':
      return grab(w, 'contact')
    case 'arm':
      return armStrike(w)
    case 'violence':
      return violence(w)
    case 'handball':
      return handball(w, guidance)
    case 'simulation':
      return settle(w, {
        restart: w.live === 'no' ? 'playOn' : 'indirectFreeKick',
        card: 'yellow',
        against: 'attacking',
        secondYellow: false,
        references: ['simulation'],
      })
    case 'none':
      return playOn('contact')
  }
}
