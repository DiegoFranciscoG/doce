/**
 * A small theatre for the tests. Each play is written as a function of time, painted on grass, and "detected" by two
 * stand-ins that answer in the same format as the real models. What is tested is everything around the models.
 */
import type { Models } from '../src/index.ts'
import { centre, type Frame, type FrameSource, type Point } from '../src/index.ts'

export interface Actor {
  /** Where the feet are, in pixels. */
  x: number
  y: number
  tall: number
  shirt: [number, number, number]
  /** 0 standing, 90 flat on the ground. Positive falls to the right. */
  lean?: number
  /** Degrees between the right arm and the trunk. */
  arm?: number
  /** How far the right foot is stretched, in heights. */
  kick?: number
}

export interface Scenery {
  actors: Actor[]
  ball?: { x: number; y: number }
  /** Another place of the stadium: the camera changed. */
  elsewhere?: boolean
}

const W = 640
const H = 360
const BALL = 5

/** The 17 points of a body, in the order of the pose model. */
export function body({ x, y, tall, lean = 0, arm = 12, kick = 0 }: Actor): Point[] {
  const turn = (lean * Math.PI) / 180
  // Written for a body standing on its feet with the origin between them, and then turned around the feet.
  const put = (dx: number, up: number): Point => ({ x: x + (dx * Math.cos(turn) + up * Math.sin(turn)) * tall, y: y - (up * Math.cos(turn) - dx * Math.sin(turn)) * tall, c: 0.95 })
  const swing = (arm * Math.PI) / 180
  const elbow = [0.11 + 0.17 * Math.sin(swing), 0.8 - 0.17 * Math.cos(swing)] as const
  const hand = [0.11 + 0.32 * Math.sin(swing), 0.8 - 0.32 * Math.cos(swing)] as const
  return [
    put(0, 0.93), put(-0.02, 0.95), put(0.02, 0.95), put(-0.04, 0.94), put(0.04, 0.94),
    put(-0.11, 0.8), put(0.11, 0.8),
    put(-0.14, 0.64), put(...elbow),
    put(-0.15, 0.49), put(...hand),
    put(-0.07, 0.51), put(0.07, 0.51),
    put(-0.07, 0.27), put(0.07 + kick / 2, 0.27),
    put(-0.07, 0.03), put(0.07 + kick, 0.03),
  ]
}

function boxOf(points: Point[], tall: number) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const pad = tall * 0.05
  return { x1: Math.min(...xs) - pad, x2: Math.max(...xs) + pad, y1: Math.min(...ys) - pad, y2: Math.max(...ys) + pad }
}

/** The grass carries its own position in red and blue, so the stand-in for the pose model knows which region it was given. */
const grassAt = (x: number, y: number) => [20 + (x / W) * 100, 200, 20 + (y / H) * 100] as const

function paint(s: Scenery, time: number): Frame {
  const data = new Float32Array(W * H * 4)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const c = s.elsewhere ? [90, 90, 140] : grassAt(x, y)
      data.set([c[0]!, c[1]!, c[2]!, 255], (y * W + x) * 4)
    }
  for (const a of s.actors) {
    const b = boxOf(body(a), a.tall)
    for (let y = Math.max(0, Math.round(b.y1)); y < Math.min(H, b.y2 - a.tall * 0.12); y++)
      for (let x = Math.max(0, Math.round(b.x1)); x < Math.min(W, b.x2); x++) data.set([...a.shirt, 255], (y * W + x) * 4)
  }
  return { width: W, height: H, time, data: data as unknown as Uint8Array }
}

const logit = (p: number) => Math.log(p / (1 - p))
const tensor = (data: number[], dims: number[]) => ({ data: Float32Array.from(data), dims })
const session = (side: number, run: (input: Float32Array) => Record<string, unknown>) => ({
  inputNames: ['input'],
  inputMetadata: [{ isTensor: true, shape: [1, 3, side, side] }],
  run: async (feed: Record<string, { data: Float32Array }>) => run(feed['input']!.data),
})

const SIDE = 48
const MEAN = [0.485, 0.456, 0.406]
const STD = [0.229, 0.224, 0.225]

function regionOf(input: Float32Array) {
  const at = (i: number, c: number) => (input[c * SIDE * SIDE + i]! * STD[c]! + MEAN[c]!) * 255
  const spots = Array.from({ length: SIDE * SIDE }, (_, i) => i).filter((i) => Math.abs(at(i, 1) - 200) < 0.01)
  const line = (along: (i: number) => number, value: (i: number) => number, size: number) => {
    // Near the edge of the picture the colour repeats, so those spots say nothing about the position.
    const inside = spots.filter((i) => value(i) > 0.5 && value(i) < size - 1.5)
    const lo = inside.reduce((m, i) => (along(i) < along(m) ? i : m))
    const hi = inside.reduce((m, i) => (along(i) > along(m) ? i : m))
    const step = (value(hi) - value(lo)) / (along(hi) - along(lo))
    return [value(lo) + 0.5 - (along(lo) + 0.5) * step, step * SIDE] as const
  }
  const [x1, w] = line((i) => i % SIDE, (i) => ((at(i, 0) - 20) / 100) * W, W)
  const [y1, h] = line((i) => Math.floor(i / SIDE), (i) => ((at(i, 2) - 20) / 100) * H, H)
  return { x1, y1, w, h }
}

export function stage(duration: number, play: (time: number) => Scenery): { models: Models; source: FrameSource } {
  let now: Scenery = play(0)
  const source: FrameSource = {
    duration,
    width: W,
    height: H,
    fps: 25,
    async frame(time) {
      now = play(time)
      return paint(now, time)
    },
  }
  const detector = session(8, () => {
    const found = [
      ...now.actors.map((a) => ({ ...boxOf(body(a), a.tall), kind: 1 })),
      ...(now.ball ? [{ x1: now.ball.x - BALL, x2: now.ball.x + BALL, y1: now.ball.y - BALL, y2: now.ball.y + BALL, kind: 37 }] : []),
    ]
    return {
      dets: tensor(found.flatMap((b) => [centre(b).x / W, centre(b).y / H, (b.x2 - b.x1) / W, (b.y2 - b.y1) / H]), [1, found.length, 4]),
      labels: tensor(found.flatMap((b) => Array.from({ length: 91 }, (_, k) => logit(k === b.kind ? 0.9 : 0.01))), [1, found.length, 91]),
    }
  })
  const pose = session(SIDE, (input) => {
    const r = regionOf(input)
    const all = now.actors.map((a) => ({ points: body(a), box: boxOf(body(a), a.tall) }))
    return {
      dets: tensor(all.flatMap(({ box: b }) => [(centre(b).x - r.x1) / r.w, (centre(b).y - r.y1) / r.h, (b.x2 - b.x1) / r.w, (b.y2 - b.y1) / r.h]), [1, all.length, 4]),
      labels: tensor(all.flatMap(() => [logit(0.02), logit(0.9)]), [1, all.length, 2]),
      keypoints: tensor(
        all.flatMap(({ points }) => [...Array<number>(17 * 3).fill(0), ...points.flatMap((p) => [(p.x - r.x1) / r.w, (p.y - r.y1) / r.h, logit(p.c)])]),
        [1, all.length, 34, 3],
      ),
    }
  })
  class Tensor {
    readonly data: Float32Array
    constructor(_: string, data: Float32Array) {
      this.data = data
    }
  }
  return { source, models: { detector, pose, Tensor } as unknown as Models }
}

export const RED: [number, number, number] = [200, 20, 30]
export const BLUE: [number, number, number] = [30, 60, 220]
export const YELLOW: [number, number, number] = [235, 215, 40]
export const WHITE: [number, number, number] = [240, 240, 240]
