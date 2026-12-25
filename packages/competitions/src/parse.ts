import type { Match } from './types.ts'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAY = /^\[?(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,?\s+)?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s/]+(\d{1,2})(?:,?\s+(\d{4}))?\]?$/
const SCORE = /\s(\d{1,2})-(\d{1,2})(?=\s|$|,)/
const NOTE = /,?\s*(?:\d+-\d+\s*pen\.?|\(\s*\d+-\d+[^)]*\)|\ba\.?e\.?t\.?|\bpen\.?|\bagg\.?.*$|\[[^\]]*\]|@.*$|#.*$)/g

export interface Parsed {
  title: string
  /** Number of teams the file says it has, when it says it. */
  declared: number | null
  matches: Match[]
}

const clean = (s: string) => s.replace(NOTE, ' ').replace(/\s+/g, ' ').trim()

/** Reads the plain text format openfootball uses. Scorers, venues and comments are skipped. */
export function parseFixtures(text: string, firstYear: number): Parsed {
  let title = ''
  const declared = /^#\s*Teams\s+(\d+)/m.exec(text)
  let round = ''
  let date = ''
  let year = firstYear
  let month = -1
  const matches: Match[] = []

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').trim()
    if (line === '' || line.startsWith('#')) continue
    if (line.startsWith('=')) {
      if (!title) title = line.replace(/^=+\s*|\s*=+$/g, '')
      continue
    }
    if (/^[▪»*]/.test(line)) {
      round = line.replace(/^[▪»*]+\s*/, '')
      continue
    }
    const day = DAY.exec(line)
    if (day) {
      const m = MONTHS.indexOf(day[1]!)
      if (day[3]) year = Number(day[3])
      // Seasons that cross the new year only write the year once.
      else if (month >= 0 && m < month - 5) year++
      month = m
      date = `${year}-${String(m + 1).padStart(2, '0')}-${day[2]!.padStart(2, '0')}`
      continue
    }
    if (/^\((?!\d{1,3}\))/.test(line) || !date) continue
    const body = line.replace(/^\(?\d{1,3}\)\s+/, '').replace(/^\d{1,2}[:.h]\d{2}(?:\s+UTC[+-]\d+)?\s+/, '')
    const match = readMatch(body)
    if (match) matches.push({ date, round, ...match })
  }
  return { title, declared: declared ? Number(declared[1]) : null, matches }
}

function readMatch(line: string): Pick<Match, 'home' | 'away' | 'score'> | null {
  const apart = / v(?:s\.?)? /.exec(line)
  if (apart) {
    const home = clean(line.slice(0, apart.index))
    const rest = line.slice(apart.index + apart[0].length)
    const s = SCORE.exec(rest)
    const away = clean(s ? rest.slice(0, s.index) : rest)
    if (!home || !away) return null
    // With penalties the shoot-out comes first and the match score goes inside the brackets.
    const inside = /pen\.?.*?\((\d+)-(\d+)/.exec(rest)
    const score = inside ? inside : s
    return { home, away, score: score ? [Number(score[1]), Number(score[2])] : null }
  }
  const s = SCORE.exec(line)
  if (!s || s.index === 0) return null
  const home = clean(line.slice(0, s.index))
  const away = clean(line.slice(s.index + s[0].length))
  return home && away && !/^\d/.test(away) ? { home, away, score: [Number(s[1]), Number(s[2])] } : null
}
