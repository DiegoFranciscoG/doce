import { apart } from './colour.ts'
import { readPoses, type Models } from './models.ts'
import { centre, height, iou, type Box, type Detection, type FrameSource, type Point, type Pose } from './types.ts'
import type { Duel, Player, Snapshot } from './incident.ts'

export type Part = 'head' | 'torso' | 'arm' | 'hand' | 'thigh' | 'shin' | 'foot'

export interface Step {
  time: number
  a: Pose | null
  b: Pose | null
  ball: Detection | null
  region: Box
}

export interface Touch {
  time: number
  /** Distance between both bodies on the screen, in player heights. Zero or less means they overlap. */
  gap: number
  partA: Part
  partB: Part
  at: { x: number; y: number }
}

export interface BodyReading {
  /** 0 upright, 1 flat on the ground, in the second after the moment. */
  fall: number
  /** 0 upright, 1 flat on the ground, before the moment. A sliding tackle starts here. */
  slide: number
  /** Player heights per second just before the moment, without the movement of the camera. */
  speed: number
  /** Closest the feet got to the ball before the moment, in player heights. */
  footToBall: number
  /** Closest the arm got to the ball, in player heights, and how far that arm was from the body. */
  armToBall: number
  armAngle: number
}

export interface Evidence {
  steps: Step[]
  touches: Touch[]
  closest: Touch | null
  a: BodyReading
  b: BodyReading
  /** Share of the frames where both players could be read. Low values mean the clip does not show enough. */
  readable: number
}

const SURE = 0.35
const CHAINS: { part: Part; joints: [number, number][] }[] = [
  { part: 'head', joints: [[0, 5], [0, 6]] },
  { part: 'torso', joints: [[5, 6], [11, 12], [5, 11], [6, 12]] },
  { part: 'arm', joints: [[5, 7], [6, 8]] },
  { part: 'hand', joints: [[7, 9], [8, 10]] },
  { part: 'thigh', joints: [[11, 13], [12, 14]] },
  { part: 'shin', joints: [[13, 15], [14, 16]] },
]
/** Half the thickness of each part, in player heights. */
const THICK: Record<Part, number> = { head: 0.06, torso: 0.09, arm: 0.03, hand: 0.025, thigh: 0.045, shin: 0.03, foot: 0.03 }

interface Limb {
  part: Part
  p: Point
  q: Point
}

function limbs(pose: Pose): Limb[] {
  const out: Limb[] = []
  for (const { part, joints } of CHAINS)
    for (const [i, j] of joints) {
      const p = pose.points[i]!
      const q = pose.points[j]!
      if (p.c >= SURE && q.c >= SURE) out.push({ part, p, q })
    }
  // The model stops at the ankle, so the foot is taken as a short piece past it, along the shin.
  for (const [k, n] of [[13, 15], [14, 16]] as const) {
    const knee = pose.points[k]!
    const ankle = pose.points[n]!
    if (knee.c < SURE || ankle.c < SURE) continue
    const tip = { x: ankle.x + (ankle.x - knee.x) * 0.3, y: ankle.y + (ankle.y - knee.y) * 0.3, c: ankle.c }
    out.push({ part: 'foot', p: ankle, q: tip })
  }
  return out
}

function pointToSegment(x: number, y: number, a: Point, b: Point): { d: number; x: number; y: number } {
  const vx = b.x - a.x
  const vy = b.y - a.y
  const len = vx * vx + vy * vy
  const t = len === 0 ? 0 : Math.min(1, Math.max(0, ((x - a.x) * vx + (y - a.y) * vy) / len))
  const px = a.x + t * vx
  const py = a.y + t * vy
  return { d: Math.hypot(x - px, y - py), x: px, y: py }
}

function cross(a: Limb, b: Limb): { x: number; y: number } | null {
  const rx = a.q.x - a.p.x
  const ry = a.q.y - a.p.y
  const sx = b.q.x - b.p.x
  const sy = b.q.y - b.p.y
  const den = rx * sy - ry * sx
  if (Math.abs(den) < 1e-9) return null
  const t = ((b.p.x - a.p.x) * sy - (b.p.y - a.p.y) * sx) / den
  const u = ((b.p.x - a.p.x) * ry - (b.p.y - a.p.y) * rx) / den
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { x: a.p.x + t * rx, y: a.p.y + t * ry } : null
}

function between(a: Limb, b: Limb): { d: number; x: number; y: number } {
  const c = cross(a, b)
  if (c) return { d: 0, ...c }
  let best = { d: Infinity, x: 0, y: 0 }
  for (const [p, s] of [[a.p, b], [a.q, b], [b.p, a], [b.q, a]] as const) {
    const r = pointToSegment(p.x, p.y, s.p, s.q)
    if (r.d < best.d) best = r
  }
  return best
}

/** Height of a player standing up, taken from the length of the limbs so that a player on the ground does not look short. */
export function stature(pose: Pose): number {
  const at = (i: number) => pose.points[i]!
  const len = (i: number, j: number) => (at(i).c >= SURE && at(j).c >= SURE ? Math.hypot(at(i).x - at(j).x, at(i).y - at(j).y) : 0)
  const torso = Math.max(len(5, 11), len(6, 12))
  const thigh = Math.max(len(11, 13), len(12, 14))
  const shin = Math.max(len(13, 15), len(14, 16))
  // Standard body proportions: torso 0.29, thigh 0.245 and shin 0.246 of the height. Foreshortening only shortens, so the largest wins.
  return Math.max(torso / 0.29, thigh / 0.245, shin / 0.246, height(pose.box) * 0.75)
}

export function touch(time: number, a: Pose, b: Pose): Touch | null {
  const tall = (stature(a) + stature(b)) / 2
  let best: Touch | null = null
  for (const p of limbs(a))
    for (const q of limbs(b)) {
      const r = between(p, q)
      const gap = r.d / tall - THICK[p.part] - THICK[q.part]
      if (!best || gap < best.gap) best = { time, gap, partA: p.part, partB: q.part, at: { x: r.x, y: r.y } }
    }
  return best
}

/** How flat the trunk is: 0 upright, 1 lying down. */
export function lean(pose: Pose): number | null {
  const [ls, rs, lh, rh] = [5, 6, 11, 12].map((i) => pose.points[i]!) as [Point, Point, Point, Point]
  if (Math.min(ls.c, rs.c, lh.c, rh.c) < SURE) return null
  const dx = Math.abs((ls.x + rs.x - lh.x - rh.x) / 2)
  const up = (lh.y + rh.y - ls.y - rs.y) / 2
  return Math.min(1, Math.max(0, Math.atan2(dx, up) / (Math.PI / 2)))
}

/** Angle between an arm and the trunk in degrees: 0 hanging down, 90 straight out, 180 above the head. */
function armAngle(pose: Pose, side: 0 | 1): number | null {
  const s = pose.points[5 + side]!
  const e = pose.points[7 + side]!
  const h = pose.points[11 + side]!
  if (Math.min(s.c, e.c, h.c) < SURE) return null
  const a = Math.atan2(e.y - s.y, e.x - s.x)
  const t = Math.atan2(h.y - s.y, h.x - s.x)
  const d = Math.abs(((a - t + 3 * Math.PI) % (2 * Math.PI)) - Math.PI)
  return (d * 180) / Math.PI
}

function follow(snaps: Snapshot[], duel: Duel, who: 'a' | 'b', from: number, to: number): Map<number, Player> {
  const start = snaps.findIndex((s) => s.time === duel.time)
  const found = new Map<number, Player>([[duel.time, duel[who]]])
  for (const dir of [-1, 1]) {
    let last = duel[who]
    for (let i = start + dir; i >= 0 && i < snaps.length; i += dir) {
      const s = snaps[i]!
      if (s.time < from - 1e-6 || s.time > to + 1e-6) break
      let best: Player | null = null
      let top = 0.25
      for (const p of s.players) {
        const c = centre(p)
        const l = centre(last)
        const near = Math.exp(-((Math.hypot(c.x - l.x, c.y - l.y) / (height(last) * 0.5)) ** 2))
        const same = p.shirt && duel[who].shirt ? Math.exp(-((apart(p.shirt, duel[who].shirt) / 25) ** 2)) : 0.5
        const v = near * (0.4 + 0.6 * same)
        if (v > top) [best, top] = [p, v]
      }
      if (!best) continue
      last = best
      found.set(s.time, best)
    }
  }
  return found
}

function matching(poses: Pose[], box: Box, taken: Pose | null): Pose | null {
  let best: Pose | null = null
  let top = 0.3
  for (const p of poses) {
    if (p === taken) continue
    const v = iou(p.box, box)
    if (v > top) [best, top] = [p, v]
  }
  return best
}

const median = (l: number[]) => (l.length === 0 ? 0 : [...l].sort((x, y) => x - y)[l.length >> 1]!)

/** Movement of the camera between two snapshots: what most players seem to share. */
function drift(from: Snapshot, to: Snapshot): { x: number; y: number } {
  const dx: number[] = []
  const dy: number[] = []
  for (const p of from.players) {
    let best: { x: number; y: number; d: number } | null = null
    for (const q of to.players) {
      const x = centre(q).x - centre(p).x
      const y = centre(q).y - centre(p).y
      const d = Math.hypot(x, y)
      if (d < height(p) * 0.6 && (!best || d < best.d)) best = { x, y, d }
    }
    if (best) {
      dx.push(best.x)
      dy.push(best.y)
    }
  }
  return dx.length < 3 ? { x: 0, y: 0 } : { x: median(dx), y: median(dy) }
}

function read(who: 'a' | 'b', steps: Step[], boxes: Map<number, Player>, snaps: Snapshot[], moment: number): BodyReading {
  let fall = 0
  let slide = 0
  let footToBall = Infinity
  let armToBall = Infinity
  let angle = 0
  for (const s of steps) {
    const pose = s[who]
    if (!pose) continue
    const flat = lean(pose)
    if (flat !== null) {
      if (s.time > moment) fall = Math.max(fall, flat)
      else slide = Math.max(slide, flat)
    }
    if (!s.ball) continue
    const tall = stature(pose)
    const c = centre(s.ball)
    const radius = (s.ball.x2 - s.ball.x1) / 2
    for (const l of limbs(pose)) {
      const d = (pointToSegment(c.x, c.y, l.p, l.q).d - radius) / tall - THICK[l.part]
      if (l.part === 'foot' && s.time <= moment + 0.05) footToBall = Math.min(footToBall, d)
      if ((l.part === 'arm' || l.part === 'hand') && d < armToBall) {
        armToBall = d
        const side = l.p === pose.points[5] || l.p === pose.points[7] ? 0 : 1
        angle = armAngle(pose, side) ?? 0
      }
    }
  }
  const before = snaps.filter((s) => s.time <= moment && s.time >= moment - 0.4 && boxes.has(s.time))
  const speeds: number[] = []
  for (let i = 1; i < before.length; i++) {
    const p = boxes.get(before[i - 1]!.time)!
    const q = boxes.get(before[i]!.time)!
    const d = drift(before[i - 1]!, before[i]!)
    speeds.push(Math.hypot(centre(q).x - centre(p).x - d.x, centre(q).y - centre(p).y - d.y) / height(p) / (before[i]!.time - before[i - 1]!.time))
  }
  return { fall, slide, speed: median(speeds), footToBall, armToBall, armAngle: angle }
}

/** Reads both bodies around the moment and measures what happened between them. */
export async function gather(models: Models, source: FrameSource, shot: Snapshot[], duel: Duel, before = 0.4, after = 0.8, onStep?: (done: number) => void): Promise<Evidence> {
  const from = duel.time - before
  const to = duel.time + after
  const boxesA = follow(shot, duel, 'a', from, to)
  const boxesB = follow(shot, duel, 'b', from, to)
  // Every frame close to the moment, one out of three later on: falling is slow, touching is not.
  const wanted = shot.filter((s, i) => s.time >= from - 1e-6 && s.time <= to + 1e-6 && (Math.abs(s.time - duel.time) < 0.25 || i % 3 === 0))
  const steps: Step[] = []
  for (const [n, s] of wanted.entries()) {
    const boxA = boxesA.get(s.time)
    const boxB = boxesB.get(s.time)
    onStep?.((n + 1) / wanted.length)
    if (!boxA && !boxB) continue
    const all = [boxA, boxB].filter((x) => x !== undefined)
    const x1 = Math.min(...all.map((q) => q.x1))
    const x2 = Math.max(...all.map((q) => q.x2))
    const y1 = Math.min(...all.map((q) => q.y1))
    const y2 = Math.max(...all.map((q) => q.y2))
    const side = Math.max(x2 - x1, y2 - y1, Math.max(...all.map(height))) * 1.35
    const cx = (x1 + x2) / 2
    const cy = (y1 + y2) / 2
    const region = { x1: cx - side / 2, x2: cx + side / 2, y1: cy - side / 2, y2: cy + side / 2 }
    const poses = await readPoses(models, await source.frame(s.time), region)
    const a = boxA ? matching(poses, boxA, null) : null
    const b = boxB ? matching(poses, boxB, a) : null
    let ball: Detection | null = null
    for (const o of s.balls) if (centre(o).x > region.x1 && centre(o).x < region.x2 && centre(o).y > region.y1 && centre(o).y < region.y2 && (!ball || o.score > ball.score)) ball = o
    steps.push({ time: s.time, a, b, ball, region })
  }
  const touches = steps.flatMap((s) => {
    const t = s.a && s.b ? touch(s.time, s.a, s.b) : null
    return t ? [t] : []
  })
  const close = touches.filter((t) => Math.abs(t.time - duel.time) <= 0.4)
  const closest = close.length === 0 ? null : close.reduce((m, t) => (t.gap < m.gap ? t : m))
  return {
    steps,
    touches,
    closest,
    a: read('a', steps, boxesA, shot, duel.time),
    b: read('b', steps, boxesB, shot, duel.time),
    readable: wanted.length === 0 ? 0 : steps.filter((s) => s.a && s.b).length / wanted.length,
  }
}
