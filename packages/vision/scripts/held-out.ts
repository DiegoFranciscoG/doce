/**
 * How the weights of moments() were chosen, and how well that choice works on plays it has not seen: each play is measured
 * with the weights picked from the others.
 */
import { shots, type Player, type Snapshot } from '../src/index.ts'
import { apart } from '../src/colour.ts'
import { area, centre, height, overlap, width } from '../src/types.ts'
import { ANNOTATED, listClips, loadModels, samplesFolder, snapshotsOf } from './samples.ts'

const models = await loadModels()
const dump: { play: string; snaps: Snapshot[] }[] = []
for (const clip of listClips(samplesFolder())) dump.push({ play: clip.play, snaps: await snapshotsOf(models, clip) })

const lying = (p: Player) => Math.min(1, Math.max(0, (width(p) / height(p) - 0.75) / 0.6))
type F = { t: number; x: number; y: number; tall: number; touch: number; gap: number; depth: number; near: number; before: number; after: number; size: number; shirt: number }
const feats = dump.map(({ play, snaps }) => {
  const parts = shots(snaps, 0.6)
  return { play, parts: parts.map((shot) => {
    const out: F[] = []
    shot.forEach((s, i) => {
      for (let m = 0; m < s.players.length; m++) for (let n = m + 1; n < s.players.length; n++) {
        const a = s.players[m]!, b = s.players[n]!
        const r = height(a) / height(b); if (r > 2.6 || r < 1 / 2.6) continue
        const tall = Math.max(height(a), height(b)), mean = (height(a) + height(b)) / 2
        const gap = Math.max(0, Math.max(a.x1, b.x1) - Math.min(a.x2, b.x2)) / mean
        if (gap > 0.4) continue
        const legs = { x: (centre(a).x + centre(b).x) / 2, y: Math.max(a.y2, b.y2) - tall * 0.15 }
        let near = 0
        for (const ball of s.balls) { const q = centre(ball); near = Math.max(near, Math.exp(-((Math.hypot(q.x - legs.x, q.y - legs.y) / (tall * 0.9)) ** 2)) * Math.min(1, ball.score + 0.3)) }
        const down = (at: Snapshot) => at.players.reduce((k, p) => (Math.hypot(centre(p).x - centre(a).x, centre(p).y - centre(a).y) < tall * 1.4 ? Math.max(k, lying(p)) : k), 0)
        let after = 0
        for (const l of shot.slice(i + 1)) { if (l.time - s.time > 0.9) break; after = Math.max(after, down(l)) }
        out.push({ t: s.time, x: centre(a).x, y: centre(a).y, tall, touch: overlap(a, b) / Math.min(area(a), area(b)), gap, depth: Math.abs(a.y2 - b.y2) / mean, near, before: down(s), after, size: Math.min(1, tall / 60), shirt: a.shirt && b.shirt ? apart(a.shirt, b.shirt) : 99 })
      }
    })
    return out
  }) }
})
type P = { shirt: number; wn: number; wf: number; wb: number; ws: number; span: number; d: number; votes: number }
function run(p: P, c: (typeof feats)[number]) {
  const cands: { t: number; v: number }[] = []
  for (const part of c.parts) {
    const all = part.filter((f) => f.shirt >= p.shirt).map((f) => {
      const close = Math.min(1, f.touch * 2) * 0.6 + Math.max(0, 1 - f.gap * 5) * 0.4 - Math.min(0.5, Math.max(0, f.depth - p.d))
      return { f, s: Math.max(0, close) * (1 - p.wn + p.wn * f.near) * (1 - p.wf + p.wf * Math.max(0, f.after - p.wb * f.before)) * (1 - p.ws + p.ws * f.size) }
    }).filter((o) => o.s > 0)
    for (const d of all) {
      let sum = 0
      for (const o of all) { const dt = Math.abs(o.f.t - d.f.t); if (dt > p.span) continue; if (Math.hypot(o.f.x - d.f.x, o.f.y - d.f.y) < d.f.tall) sum += o.s * (1 - dt / (p.span * 1.5)) }
      cands.push({ t: d.f.t, v: sum * p.votes + d.s })
    }
  }
  cands.sort((a, b) => b.v - a.v)
  const top: { t: number; v: number }[] = []
  for (const q of cands) { if (top.every((t) => Math.abs(t.t - q.t) > 0.6)) top.push(q); if (top.length === 3) break }
  return top.map((t) => t.t)
}
const grid: P[] = []
for (const shirt of [0, 10, 16]) for (const wn of [0.2, 0.55, 0.8]) for (const wf of [0, 0.4, 0.8]) for (const wb of [0, 0.5, 1]) for (const ws of [0, 0.4]) for (const span of [0.24, 0.5]) for (const d of [0.1, 0.25]) for (const votes of [0.1, 0.5]) grid.push({ shirt, wn, wf, wb, ws, span, d, votes })
const cost = (e: number) => Math.min(1, e)
const res = grid.map((p) => feats.map((c) => { const t = run(p, c); const e = t.map((x) => Math.abs(x - ANNOTATED)); return { play: c.play, e1: e[0] ?? 9, e3: Math.min(...e, 9) } }))
const acts = [...new Set(feats.map((f) => f.play))]
const held: { play: string; e1: number; e3: number }[] = []
for (const a of acts) {
  let bi = 0, bv = 1e9
  res.forEach((r, i) => { const v = r.filter((x) => x.play !== a).reduce((s, x) => s + cost(x.e1) + 0.3 * cost(x.e3), 0); if (v < bv) [bv, bi] = [v, i] })
  held.push(...res[bi]!.filter((x) => x.play === a))
}
const q = (k: 'e1' | 'e3') => { const s = held.map((x) => x[k]).sort((x, y) => x - y); return `${s.filter((x) => x <= 0.5).length} of ${s.length} within 0.5 s, median error ${s[s.length >> 1]!.toFixed(2)} s` }
console.log(`unseen plays, first guess: ${q('e1')}`)
console.log(`unseen plays, best of three: ${q('e3')}`)
