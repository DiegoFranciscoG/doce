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
