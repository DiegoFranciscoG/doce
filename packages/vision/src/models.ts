import type { InferenceSession, Tensor, TensorConstructor } from 'onnxruntime-common'
import type { Box, Detection, Frame, Pose, Scene } from './types.ts'
import { iou } from './types.ts'

/** The two ONNX models and the tensor class of whichever ONNX Runtime the platform uses. */
export interface Models {
  detector: InferenceSession
  pose: InferenceSession
  Tensor: TensorConstructor
}

const MEAN = [0.485, 0.456, 0.406] as const
const STD = [0.229, 0.224, 0.225] as const
/** COCO class numbers. */
const PERSON = 1
const BALL = 37

/** Side of the square picture a model expects. The pose model can be exported in several sizes. */
function sideOf(session: InferenceSession): number {
  const input = session.inputMetadata[0]
  const side = input?.isTensor ? input.shape.at(-1) : undefined
  if (typeof side !== 'number') throw new TypeError('The model does not say the size of its input')
  return side
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v))

/** Cuts a region, resizes it with bilinear sampling and normalises it the way the models were trained. */
export function toInput(frame: Frame, region: Box, size: number): Float32Array {
  const out = new Float32Array(3 * size * size)
  const { width: w, height: h, data } = frame
  const sx = (region.x2 - region.x1) / size
  const sy = (region.y2 - region.y1) / size
  const plane = size * size
  for (let y = 0; y < size; y++) {
    const fy = region.y1 + (y + 0.5) * sy - 0.5
    const y0 = Math.floor(fy)
    const ty = fy - y0
    const ya = Math.min(h - 1, Math.max(0, y0)) * w
    const yb = Math.min(h - 1, Math.max(0, y0 + 1)) * w
    for (let x = 0; x < size; x++) {
      const fx = region.x1 + (x + 0.5) * sx - 0.5
      const x0 = Math.floor(fx)
      const tx = fx - x0
      const xa = Math.min(w - 1, Math.max(0, x0))
      const xb = Math.min(w - 1, Math.max(0, x0 + 1))
      const i = y * size + x
      for (let c = 0; c < 3; c++) {
        const top = data[(ya + xa) * 4 + c]! * (1 - tx) + data[(ya + xb) * 4 + c]! * tx
        const low = data[(yb + xa) * 4 + c]! * (1 - tx) + data[(yb + xb) * 4 + c]! * tx
        out[c * plane + i] = ((top * (1 - ty) + low * ty) / 255 - MEAN[c]!) / STD[c]!
      }
    }
  }
  return out
}

export const whole = (f: Frame): Box => ({ x1: 0, y1: 0, x2: f.width, y2: f.height })

function readBox(dets: Float32Array, i: number, r: Box): Box {
  const w = r.x2 - r.x1
  const h = r.y2 - r.y1
  const cx = dets[i * 4]! * w + r.x1
  const cy = dets[i * 4 + 1]! * h + r.y1
  const bw = dets[i * 4 + 2]! * w
  const bh = dets[i * 4 + 3]! * h
  return { x1: cx - bw / 2, y1: cy - bh / 2, x2: cx + bw / 2, y2: cy + bh / 2 }
}

function dedupe<T extends Box & { score: number }>(items: T[], limit: number): T[] {
  const keep: T[] = []
  for (const d of items.sort((a, b) => b.score - a.score)) if (!keep.some((k) => iou(k, d) > limit)) keep.push(d)
  return keep
}

async function run(session: InferenceSession, T: TensorConstructor, input: Float32Array, size: number) {
  const tensor = new T('float32', input, [1, 3, size, size])
  return session.run({ [session.inputNames[0]!]: tensor as Tensor })
}

/** People and balls in one frame. */
export async function detect(models: Models, frame: Frame, minPerson = 0.4, minBall = 0.35): Promise<Scene> {
  const region = whole(frame)
  const side = sideOf(models.detector)
  const out = await run(models.detector, models.Tensor, toInput(frame, region, side), side)
  const dets = out['dets']!.data as Float32Array
  const labels = out['labels']!.data as Float32Array
  const classes = out['labels']!.dims[2]!
  const people: Detection[] = []
  const balls: Detection[] = []
  for (let i = 0; i < out['dets']!.dims[1]!; i++) {
    const p = sigmoid(labels[i * classes + PERSON]!)
    if (p >= minPerson) people.push({ ...readBox(dets, i, region), score: p })
    const b = sigmoid(labels[i * classes + BALL]!)
    if (b >= minBall) balls.push({ ...readBox(dets, i, region), score: b })
  }
  return { time: frame.time, people: dedupe(people, 0.75), balls: dedupe(balls, 0.4) }
}

/** Body postures inside a region. A tight region is what makes far away players readable. */
export async function readPoses(models: Models, frame: Frame, region: Box = whole(frame), minScore = 0.3): Promise<Pose[]> {
  const side = sideOf(models.pose)
  const out = await run(models.pose, models.Tensor, toInput(frame, region, side), side)
  const dets = out['dets']!.data as Float32Array
  const labels = out['labels']!.data as Float32Array
  const kps = out['keypoints']!.data as Float32Array
  const [, queries, slots, depth] = out['keypoints']!.dims as [number, number, number, number]
  const w = region.x2 - region.x1
  const h = region.y2 - region.y1
  const found: (Box & { score: number; points: Pose['points'] })[] = []
  for (let q = 0; q < queries; q++) {
    const score = sigmoid(labels[q * 2 + 1]!)
    if (score < minScore) continue
    const points: Pose['points'] = []
    // The model keeps two groups of 17 points and only the second one belongs to people.
    for (let k = slots - 17; k < slots; k++) {
      const o = (q * slots + k) * depth
      points.push({ x: kps[o]! * w + region.x1, y: kps[o + 1]! * h + region.y1, c: sigmoid(kps[o + 2]!) })
    }
    found.push({ ...readBox(dets, q, region), score, points })
  }
  return dedupe(found, 0.7).map(({ score, points, ...box }) => ({ box, score, points }))
}
