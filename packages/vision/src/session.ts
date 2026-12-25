import type { Belief } from '@doce/laws'
import { gather, type Evidence } from './evidence.ts'
import { moments, shots, watch, type Duel, type Snapshot } from './incident.ts'
import type { Models } from './models.ts'
import { interpret, type Reading } from './reading.ts'
import { kits, type Kit } from './same.ts'
import type { FrameSource } from './types.ts'

/** Frames per second of the first look. On the sample clips, four a second find the moment as often as twelve. */
const FIRST_LOOK = 4
/** Most frames the first look may take. A long video is looked at with fewer frames per second. */
const BUDGET = 240
const CLOSE_LOOK = 12.5

export interface Search {
  moments: Duel[]
  kits: Kit[]
  /** Frames per second that were actually looked at. */
  rate: number
}

export type Progress = (done: number) => void

/** First look at the whole video: which moments look like a disputed play. */
export async function findMoments(models: Models, source: FrameSource, onStep?: Progress): Promise<Search> {
  const rate = Math.min(FIRST_LOOK, BUDGET / Math.max(1, source.duration))
  const snaps = await watch(models, source, 0, source.duration, rate, onStep)
  // In a clip of one play the moments are options for the same thing. In a long video they are different plays.
  const long = source.duration > 40
  return { moments: moments(shots(snaps), long ? 6 : 3, long ? 5 : 0.6), kits: kits(snaps), rate }
}

export interface Study {
  duel: Duel
  evidence: Evidence
  reading: Reading
}

/** Close look around one moment: reads both bodies and says what it sees. Null when there are no two rivals close to each other. */
export async function studyMoment(models: Models, source: FrameSource, time: number, prior: Belief, onStep?: Progress): Promise<Study | null> {
  const from = Math.max(0, time - 0.6)
  const to = Math.min(source.duration, time + 1)
  const snaps: Snapshot[] = await watch(models, source, from, to, CLOSE_LOOK, (d) => onStep?.(d * 0.45))
  const parts = shots(snaps)
  const duel = moments(parts, 5, 0.08)
    .map((d) => ({ d, off: Math.abs(d.time - time) }))
    .filter((x) => x.off <= 0.35)
    .sort((a, b) => a.off - b.off)[0]?.d
  const shot = duel && parts.find((p) => duel.time >= p[0]!.time && duel.time <= p.at(-1)!.time)
  if (!duel || !shot) return null
  const evidence = await gather(models, source, shot, duel, 0.4, 0.8, (d) => onStep?.(0.45 + d * 0.55))
  return { duel, evidence, reading: interpret(evidence, prior) }
}
