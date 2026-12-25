import type { Belief } from '@doce/laws'
import type { BodyReading, Evidence, Part } from './evidence.ts'

/** What the video suggests, in the words of the Laws, with the reason for each guess. */
export interface Reading {
  belief: Belief
  /** Which of the two players looks like the one who committed the possible offence. */
  offender: 'a' | 'b'
  /** From 0 to 1: how much of the play could be read. Below 0.3 the guesses are close to a coin toss. */
  trust: number
  seen: Observation[]
}

export interface Observation {
  id: 'contact' | 'noContact' | 'fall' | 'slide' | 'speed' | 'ballFirst' | 'armBall' | 'high' | 'grab' | 'far'
  time?: number
  /** Number shown next to the sentence, already in the unit the sentence uses. */
  value?: number
  parts?: [Part, Part]
}

const ramp = (v: number, from: number, to: number) => Math.min(1, Math.max(0, (v - from) / (to - from)))

/**
 * Moves the starting odds with what the video shows. Each factor says how many times more often that sight goes with a value
 * than without it; it shrinks to 1 when little could be read, so an unreadable clip leaves the starting odds untouched.
 */
function shift(prior: Record<string, number>, factors: Record<string, number>, trust: number): Record<string, number> {
  const out: Record<string, number> = {}
  let sum = 0
  for (const [k, p] of Object.entries(prior)) sum += out[k] = p * (factors[k] ?? 1) ** trust
  for (const k of Object.keys(out)) out[k]! /= sum
  return out
}
/** From "half as likely" to "twice as likely" and so on: 0 gives 1/most, 0.5 gives 1, 1 gives most. */
const factor = (v: number, most: number) => most ** (2 * v - 1)

const LOW: Part[] = ['foot', 'shin']
const HIGH: Part[] = ['head', 'torso', 'arm', 'hand']

/**
 * Reads the measurements the way a person would look at them. The starting odds come from plays judged by an official panel;
 * the factors are judgement calls, not learned from data. docs/precision.md says how often the result is right.
 */
export function interpret(e: Evidence, prior: Belief): Reading {
  const trust = Math.min(1, ramp(e.readable, 0.05, 0.6))
  const seen: Observation[] = []
  if (trust < 0.3) seen.push({ id: 'far', value: Math.round(e.readable * 100) })

  // The one who ends up on the ground without having gone down first is usually the one who was fouled.
  const victim = (r: BodyReading) => r.fall - r.slide * 0.9 - (Number.isFinite(r.footToBall) ? 0 : 0.05)
  const offender = victim(e.a) > victim(e.b) ? 'b' : 'a'
  const off = e[offender]
  const vic = e[offender === 'a' ? 'b' : 'a']
  const t = e.closest
  const offPart = t ? (offender === 'a' ? t.partA : t.partB) : null
  const vicPart = t ? (offender === 'a' ? t.partB : t.partA) : null

  const touching = t ? 1 - ramp(t.gap, -0.03, 0.12) : 0.5
  if (t && touching > 0.5) seen.push({ id: 'contact', time: t.time, parts: [offPart!, vicPart!] })
  else if (t) seen.push({ id: 'noContact', time: t.time, value: Math.round(t.gap * 180) })
  if (vic.fall > 0.45) seen.push({ id: 'fall', value: Math.round(vic.fall * 90) })
  if (off.slide > 0.55) seen.push({ id: 'slide', value: Math.round(off.slide * 90) })

  const arm = [e.a, e.b].find((r) => r.armToBall < 0.03)
  const armBall = arm ? 1 - ramp(arm.armToBall, -0.03, 0.03) : 0
  if (arm) seen.push({ id: 'armBall', value: Math.round(arm.armAngle) })

  const upper = offPart ? (['arm', 'hand'].includes(offPart) ? 1 : HIGH.includes(offPart) ? 0.6 : 0) : 0.3
  const grab = upper * (1 - ramp(off.slide, 0.3, 0.7))
  if (grab > 0.7) seen.push({ id: 'grab' })
  const highFoot = offPart && vicPart && LOW.includes(offPart) && HIGH.includes(vicPart) ? 1 : 0
  if (highFoot) seen.push({ id: 'high', parts: [offPart!, vicPart!] })

  const fell = ramp(vic.fall, 0.15, 0.6)
  const first = Number.isFinite(off.footToBall) && Number.isFinite(vic.footToBall) ? 1 - ramp(off.footToBall - vic.footToBall, -0.12, 0.12) : 0.5
  if (first > 0.7) seen.push({ id: 'ballFirst' })
  if (off.speed > 2) seen.push({ id: 'speed', value: Math.round(off.speed * 1.8 * 3.6) })
  const heat = Math.min(1, ramp(off.speed, 1.5, 4) * 0.5 + ramp(off.slide, 0.4, 0.9) * 0.3 + highFoot * 0.4)

  const from = (name: keyof Belief) => {
    const row = prior[name]
    if (!row) throw new RangeError(`The starting odds have no "${name}"`)
    return row as Record<string, number>
  }
  const belief: Record<string, Record<string, number>> = {
    action: shift(from('action'), {
      challenge: factor(1 - grab * 0.8, 3),
      hold: factor(grab, 4),
      push: factor(grab, 3),
      arm: factor(vicPart === 'head' && upper === 1 ? 1 : 0.4, 4),
      // Without an arm on the ball anywhere in the play, a handball is hard to defend.
      handball: arm ? factor(armBall, 6) : 0.12,
      simulation: factor(fell * (1 - touching), 5),
      none: factor(1 - Math.max(fell, touching), 4),
    }, trust),
    contact: shift(from('contact'), { no: factor(1 - touching, 8), light: factor(1 - fell * 0.8, 2), clear: factor(touching * 0.5 + fell * 0.5, 4) }, trust),
    impact: from('impact'),
    origin: from('origin'),
    chance: from('chance'),
    manner: shift(from('manner'), { fair: factor(1 - fell, 2), reckless: factor(heat, 2), excessive: factor(heat, 2.5) }, trust),
    ballFirst: shift(from('ballFirst'), { yes: factor(first, 3), no: factor(1 - first, 3) }, trust),
    deflection: from('deflection'),
    avoidable: from('avoidable'),
    deliberate: from('deliberate'),
    arm: arm ? shift(from('arm'), { unnatural: factor(ramp(arm.armAngle, 25, 85), 4), away: factor(ramp(arm.armAngle, 20, 60), 2), tucked: factor(1 - ramp(arm.armAngle, 10, 45), 4) }, trust) : from('arm'),
  }
  return { offender, trust, seen, belief: belief as Belief }
}

/** Joins several cameras of the same play. Each one counts as much as it could be read. */
export function join(readings: Reading[]): Reading {
  if (readings.length === 0) throw new RangeError('There is nothing to join')
  if (readings.length === 1) return readings[0]!
  const best = readings.reduce((m, r) => (r.trust > m.trust ? r : m))
  const total = readings.reduce((s, r) => s + r.trust + 0.02, 0)
  const belief: Record<string, Record<string, number>> = {}
  for (const name of new Set(readings.flatMap((r) => Object.keys(r.belief)))) {
    const mix: Record<string, number> = {}
    for (const r of readings) {
      const given = (r.belief as Record<string, Record<string, number> | undefined>)[name]
      if (!given) continue
      const sum = Object.values(given).reduce((s, v) => s + v, 0)
      for (const [k, v] of Object.entries(given)) mix[k] = (mix[k] ?? 0) + (v / sum) * ((r.trust + 0.02) / total)
    }
    belief[name] = mix
  }
  // Two cameras that both read the play well leave less unseen than either alone.
  const trust = 1 - readings.reduce((p, r) => p * (1 - r.trust * 0.9), 1)
  return { belief: belief as Belief, offender: best.offender, trust, seen: best.seen }
}
