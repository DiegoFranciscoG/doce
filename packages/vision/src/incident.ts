import { apart, difference, grass, shirt, signature, type Lab } from './colour.ts'
import { detect, type Models } from './models.ts'
import { area, centre, height, overlap, width, type Detection, type Frame, type FrameSource } from './types.ts'

export interface Player extends Detection {
  shirt: Lab | null
}

export interface Snapshot {
  time: number
  players: Player[]
  balls: Detection[]
  colours: Float32Array
}

export interface Duel {
  time: number
  a: Player
  b: Player
  ball: Detection | null
  score: number
}

/** Shirts closer than this are taken as the same team. */
const SAME_SHIRT = 10

/** Looks at one frame and keeps the people who are on the pitch. */
export async function look(models: Models, frame: Frame): Promise<Snapshot> {
  const scene = await detect(models, frame)
  const players = scene.people.flatMap((p): Player[] => {
    const h = height(p)
    const feet = { x1: p.x1 - width(p) * 0.2, x2: p.x2 + width(p) * 0.2, y1: p.y2 - h * 0.12, y2: p.y2 + h * 0.12 }
    const standsOnGrass = grass(frame, feet) > 0.3
    const fillsTheFrame = h > frame.height * 0.45
    return standsOnGrass || fillsTheFrame ? [{ ...p, shirt: shirt(frame, p) }] : []
  })
  return { time: frame.time, players, balls: scene.balls, colours: signature(frame) }
}

/** Splits the snapshots where the camera changes. */
export function shots(snaps: Snapshot[], limit = 0.6): Snapshot[][] {
  const out: Snapshot[][] = []
  for (const s of snaps) {
    const last = out.at(-1)
    if (last && difference(last.at(-1)!.colours, s.colours) < limit) last.push(s)
    else out.push([s])
  }
  return out
}

function closeness(a: Player, b: Player): number {
  const touching = overlap(a, b) / Math.min(area(a), area(b))
  const tall = (height(a) + height(b)) / 2
  const gap = Math.max(0, Math.max(a.x1, b.x1) - Math.min(a.x2, b.x2)) / tall
  // Two bodies side by side on the screen may be metres apart: their feet have to be at a similar height too.
  const depth = Math.abs(a.y2 - b.y2) / tall
  return Math.min(1, touching * 2) * 0.6 + Math.max(0, 1 - gap * 5) * 0.4 - Math.min(0.5, Math.max(0, depth - 0.1))
}

const lying = (p: Player) => Math.min(1, Math.max(0, (width(p) / height(p) - 0.75) / 0.6))

function ballNear(balls: Detection[], a: Player, b: Player): { ball: Detection | null; near: number } {
  const tall = Math.max(height(a), height(b))
  const legs = { x: (centre(a).x + centre(b).x) / 2, y: Math.max(a.y2, b.y2) - tall * 0.15 }
  let best: Detection | null = null
  let near = 0
  for (const ball of balls) {
    const c = centre(ball)
    const n = Math.exp(-((Math.hypot(c.x - legs.x, c.y - legs.y) / (tall * 0.9)) ** 2)) * Math.min(1, ball.score + 0.3)
    if (n > near) [best, near] = [ball, n]
  }
  return { ball: best, near }
}

/** How much somebody is on the ground around a place in the second that follows. */
function fallAfter(shot: Snapshot[], i: number, place: { x: number; y: number }, reach: number): number {
  let most = 0
  for (const later of shot.slice(i + 1)) {
    if (later.time - shot[i]!.time > 0.9) break
    for (const p of later.players) if (Math.hypot(centre(p).x - place.x, centre(p).y - place.y) < reach) most = Math.max(most, lying(p))
  }
  return most
}

/** Every pair of rivals close to each other, with how much it looks like a disputed play. */
export function duels(shot: Snapshot[]): Duel[] {
  const out: Duel[] = []
  for (const [i, s] of shot.entries()) {
    for (let m = 0; m < s.players.length; m++)
      for (let n = m + 1; n < s.players.length; n++) {
        const a = s.players[m]!
        const b = s.players[n]!
        const ratio = height(a) / height(b)
        if (ratio > 2.6 || ratio < 1 / 2.6) continue
        if (a.shirt && b.shirt && apart(a.shirt, b.shirt) < SAME_SHIRT) continue
        const close = closeness(a, b)
        if (close <= 0) continue
        const { ball, near } = ballNear(s.balls, a, b)
        const tall = Math.max(height(a), height(b))
        const fall = fallAfter(shot, i, centre(a), tall * 1.4)
        out.push({ time: s.time, a, b, ball, score: close * (0.2 + 0.8 * near) * (0.2 + 0.8 * fall) })
      }
  }
  return out
}

const SPAN = 0.5

/**
 * The moments most likely to be the incident, best first. Neighbouring frames vote, so one lucky frame does not win.
 * It gives a few instead of one because the first guess alone misses too often: see docs/precision.md.
 */
export function moments(parts: Snapshot[][], count = 3, separation = 0.6): Duel[] {
  const ranked: { duel: Duel; vote: number }[] = []
  for (const shot of parts) {
    const all = duels(shot)
    for (const d of all) {
      const tall = Math.max(height(d.a), height(d.b))
      let vote = d.score
      for (const o of all) {
        const dt = Math.abs(o.time - d.time)
        if (dt > SPAN) continue
        if (Math.hypot(centre(o.a).x - centre(d.a).x, centre(o.a).y - centre(d.a).y) < tall) vote += 0.5 * o.score * (1 - dt / (SPAN * 1.5))
      }
      ranked.push({ duel: d, vote })
    }
  }
  ranked.sort((x, y) => y.vote - x.vote)
  const out: Duel[] = []
  for (const { duel, vote } of ranked) {
    if (out.every((o) => Math.abs(o.time - duel.time) > separation)) out.push({ ...duel, score: vote })
    if (out.length === count) break
  }
  return out
}

export async function watch(models: Models, source: FrameSource, from = 0, to = source.duration, perSecond = 12.5, onStep?: (done: number) => void): Promise<Snapshot[]> {
  const snaps: Snapshot[] = []
  const total = Math.max(1, Math.floor((to - from) * perSecond))
  for (let i = 0; i < total; i++) {
    snaps.push(await look(models, await source.frame(from + i / perSecond)))
    onStep?.((i + 1) / total)
  }
  return snaps
}
