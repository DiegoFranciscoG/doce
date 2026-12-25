import type { Belief } from '@doce/laws'
import { officialPrior, parsePremier } from '@doce/rulings'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findMoments, join, lean, readPoses, sameMatch, stature, studyMoment, toInput, touch, type Frame } from '../src/index.ts'
import { BLUE, body, RED, stage, WHITE, YELLOW, type Actor, type Scenery } from './stage.ts'

const prior = officialPrior(parsePremier(readFileSync(new URL('../../rulings/data/premier-2026-27.psv', import.meta.url), 'utf8'))).belief
/** Odds of one answer to one question. */
const odds = (belief: Belief, fact: keyof Belief, answer: string) => (belief[fact] as Record<string, number>)[answer]!
const ramp = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
/** Players who have nothing to do with the play. Without them there is nothing to tell the camera moved. */
const others = (t: number): Actor[] => [
  { x: 80 + t * 6, y: 150, tall: 90, shirt: RED },
  { x: 560 - t * 5, y: 160, tall: 92, shirt: BLUE },
  { x: 470, y: 130, tall: 88, shirt: RED },
]

/** The one in blue goes to the ground and takes the leg of the one in red, who falls. It happens at 2 s. */
const trip = (t: number): Scenery => ({
  actors: [
    ...others(t),
    { x: 190 + t * 55, y: 270, tall: 120, shirt: RED, lean: 80 * ramp(t, 2, 2.6) },
    { x: 440 - Math.min(t, 2) * 60, y: 275, tall: 120, shirt: BLUE, lean: 62 * ramp(t, 1.5, 1.9), kick: -0.35 * ramp(t, 1.6, 2) },
  ],
  ball: { x: 235 + t * 50, y: 268 },
})

/** Both run side by side, far from each other, and nobody falls. */
const race = (t: number): Scenery => ({
  actors: [...others(t), { x: 150 + t * 60, y: 270, tall: 120, shirt: RED }, { x: 215 + t * 60, y: 270, tall: 120, shirt: BLUE }],
  ball: { x: 185 + t * 60, y: 268 },
})

/** The one in blue stops a shot with the arm stretched out. */
const block = (t: number): Scenery => {
  const actor: Actor = { x: 350, y: 270, tall: 120, shirt: BLUE, arm: 88 }
  const hand = body(actor)[10]!
  const k = ramp(t, 1.2, 2)
  return { actors: [...others(t), { x: 300, y: 272, tall: 120, shirt: RED }, actor], ball: { x: 250 + (hand.x - 250) * k, y: 262 + (hand.y - 262) * k } }
}

describe('finding the play', () => {
  it('puts the trip among the first moments', async () => {
    const { models, source } = stage(4, trip)
    const steps: number[] = []
    const search = await findMoments(models, source, (d) => steps.push(d))
    expect(Math.abs(search.moments[0]!.time - 2)).toBeLessThanOrEqual(0.5)
    expect(search.rate).toBe(4)
    expect(steps.at(-1)).toBe(1)
    expect(steps).toEqual([...steps].sort((a, b) => a - b))
  })

  it('looks at a long video with fewer frames and offers more moments', async () => {
    let asked = 0
    const { models, source } = stage(300, (t) => (asked++, trip(t % 5)))
    const search = await findMoments(models, source)
    expect(asked).toBeLessThanOrEqual(242)
    expect(search.moments.length).toBeGreaterThan(3)
    const times = search.moments.map((m) => m.time).sort((a, b) => a - b)
    expect(Math.min(...times.slice(1).map((t, i) => t - times[i]!))).toBeGreaterThan(5)
  }, 20_000)

  it('does not pair players of the same team', async () => {
    const { models, source } = stage(3, (t) => ({ ...trip(t), actors: trip(t).actors.map((a) => ({ ...a, shirt: RED })) }))
    expect((await findMoments(models, source)).moments).toEqual([])
  })

  it('forgets a play when the camera changes', async () => {
    const { models, source } = stage(4, (t) => (t < 1.9 ? { actors: [], elsewhere: true } : trip(t)))
    for (const m of (await findMoments(models, source)).moments) expect(m.time).toBeGreaterThanOrEqual(1.9)
  })
})

describe('reading a play', () => {
  it('sees who fell, who went in and that they touched', async () => {
    const { models, source } = stage(4, trip)
    const study = (await studyMoment(models, source, 2, prior))!
    const { reading, evidence } = study
    expect(evidence.readable).toBeGreaterThan(0.9)
    const offender = study.duel[reading.offender]
    expect(offender.shirt![2]).toBeLessThan(0) // Blue.
    const seen = reading.seen.map((o) => o.id)
    expect(seen).toContain('contact')
    expect(seen).toContain('fall')
    expect(reading.trust).toBe(1)
    const more = (answer: string) => odds(reading.belief, 'contact', answer) / odds(prior, 'contact', answer)
    expect(more('clear')).toBeGreaterThan(1.3)
    expect(more('no')).toBeLessThan(0.5)
  })

  it('says there was no contact when there is air between them', async () => {
    const { models, source } = stage(4, race)
    const study = (await studyMoment(models, source, 2, prior))!
    const none = study.reading.seen.find((o) => o.id === 'noContact')
    expect(none?.value).toBeGreaterThanOrEqual(5)
    expect(study.reading.seen.map((o) => o.id)).not.toContain('fall')
    expect(odds(study.reading.belief, 'contact', 'no')).toBeGreaterThan(odds(prior, 'contact', 'no') * 1.5)
  })

  it('sees the ball on a stretched arm', async () => {
    const { models, source } = stage(4, block)
    const study = (await studyMoment(models, source, 2, prior))!
    const arm = study.reading.seen.find((o) => o.id === 'armBall')
    expect(arm?.value).toBeGreaterThan(70)
    expect(odds(study.reading.belief, 'action', 'handball')).toBeGreaterThan(odds(prior, 'action', 'handball') * 2)
    expect(odds(study.reading.belief, 'arm', 'unnatural')).toBeGreaterThan(odds(prior, 'arm', 'unnatural'))
  })

  it('gives nothing when the person points at a moment without rivals', async () => {
    const { models, source } = stage(4, () => ({ actors: [{ x: 200, y: 270, tall: 120, shirt: RED }] }))
    expect(await studyMoment(models, source, 2, prior)).toBeNull()
  })

  it('leaves the odds of the panel as they were when the bodies cannot be read', async () => {
    const { models, source } = stage(4, trip)
    const blind = { ...models, pose: { ...models.pose, run: async () => ({ dets: { data: new Float32Array(), dims: [1, 0, 4] }, labels: { data: new Float32Array(), dims: [1, 0, 2] }, keypoints: { data: new Float32Array(), dims: [1, 0, 34, 3] } }) } } as unknown as typeof models
    const { reading } = (await studyMoment(blind, source, 2, prior))!
    expect(reading.trust).toBe(0)
    expect(reading.seen.map((o) => o.id)).toEqual(['far'])
    for (const answer of ['no', 'light', 'clear']) expect(odds(reading.belief, 'contact', answer)).toBeCloseTo(odds(prior, 'contact', answer), 6)
  })
})

describe('several cameras', () => {
  it('gives more weight to the one that shows more', async () => {
    const good = (await (async () => { const s = stage(4, trip); return studyMoment(s.models, s.source, 2, prior) })())!.reading
    const poor = { ...good, trust: 0.05, offender: good.offender === 'a' ? 'b' : 'a', belief: prior } as typeof good
    const both = join([poor, good])
    expect(both.offender).toBe(good.offender)
    expect(both.trust).toBeGreaterThan(0.85)
    const [a, b, c] = [odds(prior, 'contact', 'clear'), odds(both.belief, 'contact', 'clear'), odds(good.belief, 'contact', 'clear')]
    expect(b).toBeGreaterThan(a)
    expect(c - b).toBeLessThan(b - a)
    for (const row of Object.values(both.belief)) expect(Object.values(row).reduce((s, v) => s + v, 0)).toBeCloseTo(1, 6)
    expect(join([good])).toBe(good)
    expect(() => join([])).toThrow(RangeError)
  })

  it('tells matches apart by their shirts', async () => {
    const clip = async (home: Actor['shirt'], away: Actor['shirt'], shift: number) => {
      const { models, source } = stage(4, (t) => ({ ...trip(t), actors: trip(t).actors.map((a) => ({ ...a, x: a.x + shift, shirt: a.shirt === RED ? home : away })) }))
      return (await findMoments(models, source)).kits
    }
    const [one, other, third] = await Promise.all([clip(RED, BLUE, 0), clip(RED, BLUE, 30), clip(YELLOW, WHITE, 0)])
    expect(sameMatch(one, other)).toBe('same')
    expect(sameMatch(one, third)).toBe('different')
    expect(sameMatch(one, [])).toBe('unsure')
  })
})

describe('geometry', () => {
  const pose = (a: Partial<Actor>) => {
    const points = body({ x: 100, y: 200, tall: 100, shirt: RED, ...a })
    const xs = points.map((p) => p.x)
    const ys = points.map((p) => p.y)
    return { points, score: 1, box: { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) } }
  }

  it('measures how flat a body is', () => {
    expect(lean(pose({}))).toBeCloseTo(0, 5)
    expect(lean(pose({ lean: 45 }))).toBeCloseTo(0.5, 2)
    expect(lean(pose({ lean: 90 }))).toBeCloseTo(1, 2)
    const hidden = pose({})
    hidden.points[5]!.c = 0.1
    expect(lean(hidden)).toBeNull()
  })

  it('does not shrink a player who is on the ground', () => {
    expect(stature(pose({ lean: 85 })) / stature(pose({}))).toBeCloseTo(1, 1)
  })

  it('finds which parts meet', () => {
    const t = touch(0, pose({}), pose({ x: 160, kick: -0.55 }))!
    expect(t.gap).toBeLessThan(0)
    expect(['shin', 'foot', 'thigh']).toContain(t.partA)
    expect(touch(0, pose({}), pose({ x: 300 }))!.gap).toBeGreaterThan(1)
  })

  it('feeds the model the region it asked for', async () => {
    const frame: Frame = { width: 4, height: 4, time: 0, data: Uint8Array.from({ length: 64 }, (_, i) => (i % 4 === 0 ? (i / 4) * 16 : 0)) }
    const same = toInput(frame, { x1: 0, y1: 0, x2: 4, y2: 4 }, 4)
    for (let i = 0; i < 16; i++) expect(same[i]! * 0.229 + 0.485).toBeCloseTo((i * 16) / 255, 5)
    const half = toInput(frame, { x1: 2, y1: 2, x2: 4, y2: 4 }, 1)
    expect(half[0]! * 0.229 + 0.485).toBeCloseTo((12.5 * 16) / 255, 5)
  })

  it('places a body where it is, whatever region it is read from', async () => {
    const { models, source } = stage(4, trip)
    const [first] = await readPoses(models, await source.frame(0), { x1: 40, y1: 100, x2: 300, y2: 340 })
    const real = [...trip(0).actors.map(body)].find((b) => Math.abs(b[0]!.x - first!.points[0]!.x) < 2)
    expect(real).toBeDefined()
    expect(Math.abs(real![16]!.y - first!.points[16]!.y)).toBeLessThan(2)
  })
})
