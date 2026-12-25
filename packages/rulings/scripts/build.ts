/** Turns the table typed from the official documents into the file the API and the app read. */
import { readFileSync, writeFileSync } from 'node:fs'
import { measure, officialPrior, parsePremier, type RulingsFile } from '../src/index.ts'

const folder = new URL('../data/', import.meta.url)
const rulings = parsePremier(readFileSync(new URL('premier-2026-27.psv', folder), 'utf8'))
const file: RulingsFile = {
  body: 'Panel de jugadas clave de la Premier League',
  season: '2026-27',
  rounds: [...new Set(rulings.map((r) => Number(r.round)))].sort((a, b) => a - b),
  prior: officialPrior(rulings).belief,
  measured: measure(rulings),
  rulings,
}
writeFileSync(new URL('rulings.json', folder), `${JSON.stringify(file)}\n`)
console.log(`${rulings.length} rulings from rounds ${file.rounds.join(', ')}`, file.measured)
