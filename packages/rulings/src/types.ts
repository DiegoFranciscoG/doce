import type { Belief } from '@doce/laws'

export type CallKind =
  | 'penaltyGiven'
  | 'penaltyNotGiven'
  | 'redGiven'
  | 'redNotGiven'
  | 'secondYellow'
  | 'goalGiven'
  | 'goalDisallowed'

export type Votes = { right: number; wrong: number }

/** One incident already judged by an official body. */
export interface OfficialRuling {
  id: string
  body: 'premier-kmi' | 'uefa-var'
  competition: string
  season: string
  round: string
  home: string
  away: string
  minute: string
  /** What the referee did on the pitch. */
  call: CallKind
  about: string
  offender: string | null
  opponent: string | null
  onField: Votes
  overturned: boolean
  afterVar: Votes | null
  /** Short codes for the facts the body describes. */
  facts: string[]
  why: string
  source: string
}

/** The body thinks the referee got it right on the pitch. */
export const callWasRight = (r: OfficialRuling) => r.onField.right > r.onField.wrong

export interface RulingsFile {
  body: string
  season: string
  rounds: number[]
  /** How often each fact shows up in these plays: the starting odds when nobody has answered anything. */
  prior: Belief
  measured: Measured
  rulings: OfficialRuling[]
}

/** How the program did against the panel. It is worked out again every time the file is built, so nobody writes it by hand. */
export interface Measured {
  /** Plays whose ruling says enough to work with, and those where both reach the same conclusion. */
  checked: number
  agrees: number
  /** Calls the panel considered wrong, and those the program also finds wrong. */
  wrong: number
  found: number
  /** The same plays starting only with the place and the kind of play, and after at most four more answers. */
  withoutAsking: number
  asking: number
  /** Answers it needs on average after the first two. */
  questions: number
}
