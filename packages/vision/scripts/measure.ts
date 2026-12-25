/**
 * Measures the reading of the video against plays a referee already labelled. Prints totals only, never a play by itself:
 * the clips are private and nothing about them can end up in a public log.
 */
import { readFileSync } from 'node:fs'
import { evaluate } from '@doce/laws'
import { officialPrior, parsePremier } from '@doce/rulings'
import { gather, interpret, join, kits, moments, sameMatch, shots, type Kit, type Reading } from '../src/index.ts'
import { openClip } from '../src/node.ts'
import { ANNOTATED, listClips, loadModels, readLabels, samplesFolder, snapshotsOf } from './samples.ts'

const folder = samplesFolder()
const labels = readLabels(folder)
const models = await loadModels()
const rulings = parsePremier(readFileSync(new URL('../../rulings/data/premier-2026-27.psv', import.meta.url), 'utf8'))
const prior = officialPrior(rulings).belief

const first: number[] = []
const three: number[] = []
const plays = new Map<string, Reading[]>()
const seen: { play: string; kits: Kit[] }[] = []
let unread = 0

for (const clip of listClips(folder)) {
  if (!labels[clip.play]) continue
  const snaps = await snapshotsOf(models, clip)
  seen.push({ play: clip.play, kits: kits(snaps) })
  const parts = shots(snaps)
  const found = moments(parts)
  const errors = found.map((d) => Math.abs(d.time - ANNOTATED))
  first.push(errors[0] ?? Infinity)
  three.push(Math.min(Infinity, ...errors))
  // The candidate closest to the annotation stands for the one a person would tap.
  const duel = found.sort((a, b) => Math.abs(a.time - ANNOTATED) - Math.abs(b.time - ANNOTATED))[0]
  const shot = duel && parts.find((p) => duel.time >= p[0]!.time && duel.time <= p.at(-1)!.time)
  if (!duel || !shot) continue
  const evidence = await gather(models, await openClip(clip.path), shot, duel)
  const reading = interpret(evidence, prior)
  if (reading.trust < 0.3) unread++
  plays.set(clip.play, [...(plays.get(clip.play) ?? []), reading])
}

let right = 0
let sure = 0
for (const [play, readings] of plays) {
  const { belief } = join(readings)
  const verdict = evaluate({ ...belief, place: { outside: 1 } })
  const nothing = verdict.options.filter((o) => o.restart === 'playOn').reduce((s, o) => s + o.probability, 0)
  const offence = labels[play]!['Offence'] === 'Offence'
  if (verdict.best.restart !== 'playOn' === offence) right++
  if (Math.max(nothing, 1 - nothing) >= 0.7) sure++
}

const middle = (l: number[]) => [...l].sort((a, b) => a - b)[l.length >> 1]!.toFixed(2)
const near = (l: number[]) => l.filter((e) => e <= 0.5).length
console.log(`clips: ${first.length}, plays: ${plays.size}`)
console.log(`moment, first guess: ${near(first)} within 0.5 s, median error ${middle(first)} s`)
console.log(`moment, best of three: ${near(three)} within 0.5 s, median error ${middle(three)} s`)
console.log(`clips where the bodies cannot be read: ${unread}`)
console.log(`foul or not, video alone, most likely answer: ${right} of ${plays.size} right; at least 70 % sure in ${sure}`)

const pairs = seen.flatMap((a, i) => seen.slice(i + 1).map((b) => ({ same: a.play === b.play, says: sameMatch(a.kits, b.kits) })))
const count = (same: boolean, says: string) => pairs.filter((p) => p.same === same && p.says === says).length
for (const same of [true, false])
  console.log(`${pairs.filter((p) => p.same === same).length} pairs of ${same ? 'the same play' : 'different plays'}: ${count(same, 'same')} same, ${count(same, 'unsure')} unsure, ${count(same, 'different')} different`)
