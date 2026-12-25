import type { Models } from '@doce/vision'

type Ort = typeof import('onnxruntime-web')
interface Manifest {
  version: string
  models: Record<'detector' | 'pose', { bytes: number; parts: string[] }>
}

const BASE = process.env.EXPO_BASE_URL ?? ''
let loading: Promise<Models> | null = null

/** The runtime loads its own workers and binary by address, so it stays out of the bundle. */
function loadOrt(): Promise<Ort> {
  const page = globalThis as unknown as { ort?: Ort }
  if (page.ort) return Promise.resolve(page.ort)
  return new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = `${BASE}/ort/ort.wasm.min.js`
    s.onload = () => (page.ort ? resolve(page.ort) : reject(new Error('The runtime did not start')))
    s.onerror = () => reject(new Error('The runtime could not be downloaded'))
    document.head.append(s)
  })
}

async function part(url: string, cache: Cache | null, onBytes: (n: number) => void): Promise<Uint8Array> {
  const kept = await cache?.match(url)
  const res = kept ?? (await fetch(url))
  if (!res.ok || !res.body) throw new Error(`Model part not available (${res.status})`)
  const copy = kept || !cache ? null : res.clone()
  const chunks: Uint8Array[] = []
  const reader = res.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    onBytes(value.length)
  }
  if (copy) await cache!.put(url, copy).catch(() => {})
  const out = new Uint8Array(chunks.reduce((s, c) => s + c.length, 0))
  let at = 0
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

async function start(onStep: (done: number) => void): Promise<Models> {
  const manifest = (await (await fetch(`${BASE}/models/manifest.json`)).json()) as Manifest
  const all = Object.values(manifest.models)
  const total = all.reduce((s, m) => s + m.bytes, 0)
  // Private windows may refuse to keep files. Then they are downloaded each time.
  const cache = await globalThis.caches?.open(`doce-models-${manifest.version}`).catch(() => null)
  let bytes = 0
  const count = (n: number) => onStep(Math.min(1, (bytes += n) / total))
  const [ort, detector, pose] = await Promise.all([
    loadOrt(),
    ...(['detector', 'pose'] as const).map(async (name) => {
      const pieces = await Promise.all(manifest.models[name].parts.map((p) => part(`${BASE}/models/${p}`, cache ?? null, count)))
      return new Blob(pieces as BlobPart[]).arrayBuffer()
    }),
  ] as const) as [Ort, ArrayBuffer, ArrayBuffer]

  ort.env.wasm.wasmPaths = `${BASE}/ort/`
  // Several threads need a page isolated from others. Without it, one thread works, only slower.
  ort.env.wasm.numThreads = globalThis.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1
  ort.env.wasm.proxy = true
  const options = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' as const }
  return {
    detector: await ort.InferenceSession.create(detector, options),
    pose: await ort.InferenceSession.create(pose, options),
    Tensor: ort.Tensor,
  } as unknown as Models
}

/** Downloads the models once and keeps them. A failure is forgotten, so that trying again works. */
export function loadModels(onStep: (done: number) => void): Promise<Models> {
  loading ??= start(onStep).catch((e: unknown) => {
    loading = null
    throw e
  })
  return loading
}
