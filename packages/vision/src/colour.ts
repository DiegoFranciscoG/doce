import type { Box, Frame } from './types.ts'

export type Lab = [number, number, number]

function linear(v: number): number {
  const s = v / 255
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}

const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116)

export function toLab(r: number, g: number, b: number): Lab {
  const R = linear(r)
  const G = linear(g)
  const B = linear(b)
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047)
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B)
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

/** Lightness counts half: a shirt in the shade is still the same shirt. */
export const apart = (a: Lab, b: Lab) => Math.hypot((a[0] - b[0]) * 0.5, a[1] - b[1], a[2] - b[2])

export const isGrass = (r: number, g: number, b: number) => g > 45 && g > r * 1.08 && g > b * 1.25

function clip(frame: Frame, b: Box) {
  return {
    x1: Math.max(0, Math.floor(b.x1)),
    y1: Math.max(0, Math.floor(b.y1)),
    x2: Math.min(frame.width, Math.ceil(b.x2)),
    y2: Math.min(frame.height, Math.ceil(b.y2)),
  }
}

/** Share of grass pixels in a region. */
export function grass(frame: Frame, region: Box): number {
  const r = clip(frame, region)
  const step = Math.max(1, Math.floor(Math.sqrt(((r.x2 - r.x1) * (r.y2 - r.y1)) / 900)))
  let hit = 0
  let all = 0
  for (let y = r.y1; y < r.y2; y += step)
    for (let x = r.x1; x < r.x2; x += step) {
      const i = (y * frame.width + x) * 4
      all++
      if (isGrass(frame.data[i]!, frame.data[i + 1]!, frame.data[i + 2]!)) hit++
    }
  return all === 0 ? 0 : hit / all
}

/** Typical shirt colour: the middle value of the chest area, leaving the grass out. */
export function shirt(frame: Frame, person: Box): Lab | null {
  const w = person.x2 - person.x1
  const h = person.y2 - person.y1
  const r = clip(frame, { x1: person.x1 + w * 0.28, x2: person.x2 - w * 0.28, y1: person.y1 + h * 0.18, y2: person.y1 + h * 0.48 })
  const step = Math.max(1, Math.floor(Math.sqrt(((r.x2 - r.x1) * (r.y2 - r.y1)) / 400)))
  const px: Lab[] = []
  for (let y = r.y1; y < r.y2; y += step)
    for (let x = r.x1; x < r.x2; x += step) {
      const i = (y * frame.width + x) * 4
      const [R, G, B] = [frame.data[i]!, frame.data[i + 1]!, frame.data[i + 2]!]
      if (!isGrass(R, G, B)) px.push(toLab(R, G, B))
    }
  if (px.length < 4) return null
  const middle = (k: 0 | 1 | 2) => px.map((p) => p[k]).sort((a, b) => a - b)[px.length >> 1]!
  return [middle(0), middle(1), middle(2)]
}

/** Coarse colour histogram of a frame, for telling when the camera changes. */
export function signature(frame: Frame): Float32Array {
  const bins = new Float32Array(64)
  const step = Math.max(1, Math.floor(Math.sqrt((frame.width * frame.height) / 4000)))
  let n = 0
  for (let y = 0; y < frame.height; y += step)
    for (let x = 0; x < frame.width; x += step) {
      const i = (y * frame.width + x) * 4
      bins[((frame.data[i]! >> 6) << 4) | ((frame.data[i + 1]! >> 6) << 2) | (frame.data[i + 2]! >> 6)]!++
      n++
    }
  return bins.map((v) => v / n)
}

/** 0 when two frames have the same colours, 1 when they share none. */
export function difference(a: Float32Array, b: Float32Array): number {
  let common = 0
  for (let i = 0; i < a.length; i++) common += Math.min(a[i]!, b[i]!)
  return 1 - common
}
