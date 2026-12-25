/**
 * Builds data/ from the newest files of openfootball (public domain, CC0). Runs every day in CI.
 * A competition whose file disappears or shrinks keeps its previous data, and the run says so.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATALOG, parseFixtures, type Competition, type CompetitionFile } from '../src/index.ts'

const work = process.env['OPENFOOTBALL'] ?? join(import.meta.dirname, '../.openfootball')
const out = join(import.meta.dirname, '../data')
const year = new Date().getUTCFullYear()
const git = (args: string[], cwd?: string) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()

mkdirSync(work, { recursive: true })
for (const repo of new Set(CATALOG.map((c) => c.repo))) {
  const folder = join(work, repo)
  if (existsSync(folder)) git(['pull', '--quiet', '--ff-only'], folder)
  else git(['clone', '--quiet', '--filter=blob:none', `https://github.com/openfootball/${repo}`, folder])
}

/** Places that are still open in a cup, like "Winner Match 3" or "2A", are not teams. */
function teamsOf(file: Pick<CompetitionFile, 'fixtures'>): string[] {
  return [...new Set(file.fixtures.flatMap((m) => [m.home, m.away]))]
    .filter((t) => !/^(?:\d[A-L]\b|[WL]\d+$|Winner|Loser|Group|TBD|N\.N\.)/.test(t))
    .sort((a, b) => a.localeCompare(b, 'es'))
}

mkdirSync(join(out, 'fixtures'), { recursive: true })
const index: Competition[] = []
const problems: string[] = []
for (const c of CATALOG) {
  const file = join(out, 'fixtures', `${c.id}.json`)
  const before = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as CompetitionFile) : null
  let next: CompetitionFile | null = null
  for (const y of [year, year - 1, year - 2]) {
    const season = c.split ? `${y}-${String((y + 1) % 100).padStart(2, '0')}` : String(y)
    const path = c.path.replace('{y}', season)
    const full = join(work, c.repo, path)
    if (!existsSync(full)) continue
    const parsed = parseFixtures(readFileSync(full, 'utf8'), y)
    const matches = parsed.matches
    if (c.also) matches.push(...parseFixtures(readFileSync(join(work, c.repo, c.also), 'utf8'), y).matches)
    const teams = teamsOf({ fixtures: matches })
    if (parsed.declared && parsed.declared !== teams.length) problems.push(`${c.id}: the file declares ${parsed.declared} teams and ${teams.length} were read`)
    if (teams.length < 4) {
      problems.push(`${c.id}: ${path} gave ${teams.length} teams`)
      continue
    }
    const played = matches.filter((m) => m.score)
    next = {
      id: c.id,
      name: c.name,
      country: c.country,
      region: c.region,
      season: c.path.includes('{y}') ? season : '2026',
      teams,
      matches: matches.length,
      lastResult: played.length ? played.map((m) => m.date).sort().at(-1)! : null,
      source: `https://github.com/openfootball/${c.repo}/blob/master/${path}`,
      sourceDate: git(['log', '-1', '--format=%cs', '--', path], join(work, c.repo)),
      fixtures: matches,
    }
    break
  }
  if (!next || (before && before.season === next.season && next.matches < before.matches * 0.9)) {
    problems.push(`${c.id}: ${next ? `only ${next.matches} matches, there were ${before!.matches}` : 'no file for the last three seasons'}`)
    if (!before) continue
    next = before
  }
  writeFileSync(file, `${JSON.stringify(next)}\n`)
  const { fixtures: _, ...summary } = next
  index.push(summary)
}
writeFileSync(join(out, 'competitions.json'), `${JSON.stringify(index, null, 1)}\n`)
console.log(`${index.length} competitions, ${new Set(index.flatMap((c) => c.teams)).size} team names`)
for (const p of problems) console.log(`warning: ${p}`)
