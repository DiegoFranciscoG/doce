export interface Match {
  /** ISO date, in the local calendar of the competition. */
  date: string
  round: string
  home: string
  away: string
  /** Final score, or null while the source has not published it. */
  score: [number, number] | null
}

export interface Competition {
  id: string
  name: string
  country: string
  region: Region
  season: string
  teams: string[]
  matches: number
  /** Last match with a published score. */
  lastResult: string | null
  /** File the data came from and the day it last changed there. */
  source: string
  sourceDate: string
}

export type Region = 'Mundial' | 'UEFA' | 'CONMEBOL' | 'CONCACAF' | 'CAF' | 'AFC' | 'OFC'

export interface CompetitionFile extends Competition {
  fixtures: Match[]
}
