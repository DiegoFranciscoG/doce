export interface Frame {
  width: number
  height: number
  /** RGBA, four bytes per pixel. */
  data: Uint8Array | Uint8ClampedArray
  /** Seconds from the start of the video. */
  time: number
}

export interface Box {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Detection extends Box {
  score: number
}

export interface Point {
  x: number
  y: number
  /** Confidence from 0 to 1. */
  c: number
}

/** COCO order: nose, eyes, ears, shoulders, elbows, wrists, hips, knees, ankles. Left first. */
export type Pose = { box: Box; score: number; points: Point[] }

export interface Scene {
  time: number
  people: Detection[]
  balls: Detection[]
}

/** Gives frames of a video at any time. Each platform brings its own. */
export interface FrameSource {
  duration: number
  width: number
  height: number
  /** Frames per second of the file, when it is known. */
  fps: number
  frame(time: number): Promise<Frame>
}

export const width = (b: Box) => b.x2 - b.x1
export const height = (b: Box) => b.y2 - b.y1
export const area = (b: Box) => Math.max(0, width(b)) * Math.max(0, height(b))
export const centre = (b: Box) => ({ x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 })

export function overlap(a: Box, b: Box): number {
  const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1)
  const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1)
  return w > 0 && h > 0 ? w * h : 0
}

export function iou(a: Box, b: Box): number {
  const i = overlap(a, b)
  return i === 0 ? 0 : i / (area(a) + area(b) - i)
}
