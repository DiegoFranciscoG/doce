/** Leaves in public/ what the web version downloads by address: the models in pieces, the runtime and the matches. */
import { createHash } from 'node:crypto'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const here = join(import.meta.dirname, '..')
const root = join(here, '../..')
const models = join(root, 'models')
/** Cloudflare takes files of up to 25 MiB. */
const PIECE = 20 * 1024 * 1024
const NAMES = ['detector', 'pose'] as const

for (const n of NAMES)
  if (!existsSync(join(models, `${n}.onnx`))) {
    console.error(`models/${n}.onnx is missing. See lab/README.md: "npm run models" builds it.`)
    process.exit(1)
  }

const out = (name: string) => {
  const folder = join(here, 'public', name)
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  return folder
}

const target = out('models')
const all = createHash('sha256')
const manifest: Record<string, { bytes: number; parts: string[] }> = {}
for (const n of NAMES) {
  const data = readFileSync(join(models, `${n}.onnx`))
  all.update(data)
  const parts: string[] = []
  for (let i = 0; i * PIECE < data.length; i++) {
    const name = `${n}.${i}.bin`
    writeFileSync(join(target, name), data.subarray(i * PIECE, (i + 1) * PIECE))
    parts.push(name)
  }
  manifest[n] = { bytes: data.length, parts }
}
writeFileSync(join(target, 'manifest.json'), JSON.stringify({ version: all.digest('hex').slice(0, 12), models: manifest }))

const runtime = dirname(createRequire(import.meta.url).resolve('onnxruntime-web'))
const ort = out('ort')
for (const f of ['ort.wasm.min.js', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copyFileSync(join(runtime, f), join(ort, f))

cpSync(join(root, 'packages/competitions/data/fixtures'), out('data/fixtures'), { recursive: true })

// The phone apps carry the models whole.
mkdirSync(join(here, 'assets/models'), { recursive: true })
for (const n of NAMES) copyFileSync(join(models, `${n}.onnx`), join(here, 'assets/models', `${n}.onnx`))

console.log(NAMES.map((n) => `${n} ${(statSync(join(models, `${n}.onnx`)).size / 1e6).toFixed(0)} MB`).join(', '))
