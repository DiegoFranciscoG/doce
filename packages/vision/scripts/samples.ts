import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as ort from 'onnxruntime-node'
import { watch, type Models, type Snapshot } from '../src/index.ts'
import { openClip } from '../src/node.ts'

export interface Clip {
  play: string
  camera: string
  path: string
}

/** Second of the clip where the annotators placed the possible foul. All the clips are cut around it. */
export const ANNOTATED = 3

export function samplesFolder(): string {
  const folder = process.env['SAMPLES']
  if (!folder) throw new Error('Set SAMPLES to a folder with action_N/clip_N.mp4 and annotations.json')
  return folder
}

/** Clips that are played from the start of the action. Cameras marked as useless by the annotators are left out. */
export function listClips(folder: string): Clip[] {
  return readdirSync(folder)
    .filter((d) => d.startsWith('action_'))
    .sort((a, b) => Number(a.slice(7)) - Number(b.slice(7)))
    .flatMap((d) =>
      readdirSync(join(folder, d))
        .filter((f) => f.endsWith('.mp4'))
        .sort()
        .map((f) => ({ play: d.slice(7), camera: f.slice(5, -4), path: join(folder, d, f) })),
    )
}

export function readLabels(folder: string): Record<string, Record<string, string>> {
  return (JSON.parse(readFileSync(join(folder, 'annotations.json'), 'utf8')) as { Actions: Record<string, Record<string, string>> }).Actions
}

export async function loadModels(threads = 4): Promise<Models> {
  const folder = process.env['MODELS'] ?? join(import.meta.dirname, '../../../models')
  const options = { intraOpNumThreads: threads }
  return {
    detector: await ort.InferenceSession.create(join(folder, 'detector.onnx'), options),
    pose: await ort.InferenceSession.create(join(folder, 'pose.onnx'), options),
    Tensor: ort.Tensor,
  }
}

/** Detections of a clip. They are kept in CACHE when it is set, because they never change and take most of the time. */
export async function snapshotsOf(models: Models, clip: Clip): Promise<Snapshot[]> {
  const cache = process.env['CACHE']
  const file = cache ? join(cache, `${clip.play}-${clip.camera}.json`) : null
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as Snapshot[]
  const snaps = await watch(models, await openClip(clip.path))
  if (file) {
    mkdirSync(cache!, { recursive: true })
    writeFileSync(file, JSON.stringify(snaps.map((s) => ({ ...s, colours: [...s.colours] }))))
  }
  return snaps
}
