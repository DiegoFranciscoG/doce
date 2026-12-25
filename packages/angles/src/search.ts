export interface Play {
  home: string
  away: string
  /** Day of the match, as YYYY-MM-DD. */
  date?: string
  minute?: number
  player?: string
  what: 'penalty' | 'foul' | 'red' | 'handball' | 'goal'
  country?: string
}

const FILLER = /(?<!\p{L})(?:FC|CF|AFC|SC|AC|CD|UD|RC|RCD|SD|CA|SV|TSG|VfB|VfL|FSV|OGC|AS|AJ|SSC|US|BC|CS|FK|SK|PAE|SFP|SE|EC|FR|Club|de Fútbol|Fútbol|Football|Balompié|Calcio)(?!\p{L})\.?/gu

/** The name people use for a club, without its legal letters, the country tag or the founding year. */
export function shortName(team: string): string {
  const plain = team.replace(/\([A-Z]{3}\)/g, '').replace(/^\d\.\s*/, '').replace(/\b(?:18|19)\d\d\b/g, '')
  const short = plain.replace(FILLER, ' ').replace(/\s+de\s*$/, '').replace(/^\s*de\s+/, '').replace(/\s+/g, ' ').trim()
  return short.length >= 3 ? short : plain.replace(/\s+/g, ' ').trim()
}

const WORDS: Record<string, Record<Play['what'], string>> = {
  es: { penalty: 'penal', foul: 'falta', red: 'expulsión roja', handball: 'mano penal', goal: 'gol' },
  en: { penalty: 'penalty', foul: 'foul', red: 'red card', handball: 'handball', goal: 'goal' },
  fr: { penalty: 'penalty', foul: 'faute', red: 'carton rouge', handball: 'main', goal: 'but' },
  de: { penalty: 'Elfmeter', foul: 'Foul', red: 'Rote Karte', handball: 'Handspiel', goal: 'Tor' },
  it: { penalty: 'rigore', foul: 'fallo', red: 'espulsione', handball: 'fallo di mano', goal: 'gol' },
  pt: { penalty: 'pênalti', foul: 'falta', red: 'expulsão', handball: 'mão na bola', goal: 'gol' },
}

const LANGUAGE: Record<string, string> = { Inglaterra: 'en', Escocia: 'en', 'Estados Unidos': 'en', Francia: 'fr', Alemania: 'de', Italia: 'it', Portugal: 'pt', Brasil: 'pt' }

/** What to look for, first in the language of the competition and then in Spanish. */
export function searches(play: Play): string[] {
  const teams = `${shortName(play.home)} ${shortName(play.away)}`
  const languages = [...new Set([LANGUAGE[play.country ?? ''] ?? 'es', 'es', 'en'])].slice(0, 2)
  const who = play.player?.trim() ? ` ${play.player.trim()}` : ''
  return languages.map((l) => `${teams} ${WORDS[l]![play.what]}${who}`)
}

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export interface Found {
  id: string
  title: string
  channel: string
  published: string
}

/**
 * How well a result fits the play by what its title and date say. It never proves that it is the same play:
 * that is left to the person who watches it.
 */
export function fit(result: Found, play: Play): number {
  const title = fold(result.title)
  const named = (team: string) => {
    const words = fold(shortName(team)).split(' ').filter((w) => w.length > 3)
    return words.length === 0 ? title.includes(fold(shortName(team))) : words.some((w) => title.includes(w))
  }
  let score = (named(play.home) ? 0.3 : 0) + (named(play.away) ? 0.3 : 0)
  if (play.player && title.includes(fold(play.player).split(' ').at(-1)!)) score += 0.15
  if (Object.values(WORDS).some((w) => fold(w[play.what]).split(' ').every((p) => title.includes(p)))) score += 0.1
  if (play.date) {
    const days = (Date.parse(result.published) - Date.parse(play.date)) / 86_400_000
    // A video from before the match cannot show it.
    if (days < -1) return 0
    score += days <= 4 ? 0.15 : days <= 30 ? 0.05 : 0
  }
  return Math.round(score * 100) / 100
}
