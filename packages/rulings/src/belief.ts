import type { Belief } from '@doce/laws'
import type { OfficialRuling } from './types.ts'

/** Turns the facts a body wrote down into what the Laws need. Returns null when it gave no facts to work with. */
export function toBelief(r: OfficialRuling): Belief | null {
  const has = (code: string) => r.facts.includes(code)
  if (r.facts.length === 0 || has('retraso')) return null

  const penalty = r.call === 'penaltyGiven' || r.call === 'penaltyNotGiven'
  const goal = r.call === 'goalGiven' || r.call === 'goalDisallowed'
  const b: Belief = {
    place: (penalty || has('area')) && !has('fuera') ? { area: 1 } : { outside: 1 },
    side: goal ? { attacking: 1 } : { defending: 1 },
    chance: has('ocasion_si') ? { obvious: 1 } : has('cobertura') || has('ataque') ? { promising: 1 } : { none: 1 },
    booked: r.call === 'secondYellow' || has('amonestado') ? { yes: 1 } : { no: 1 },
  }

  if (r.about === 'mano') {
    if (has('sinprueba')) return { ...b, action: { none: 1 } }
    b.action = { handball: 1 }
    b.deliberate = { no: 1 }
    b.arm = has('hombro') ? { shoulder: 1 } : has('brazo_no') ? { unnatural: 1 } : has('brazo_ok') || has('apoyo') ? { natural: 1 } : { away: 1 }
    b.deflection = has('rebote') ? { clear: 1 } : { none: 1 }
    b.avoidable = has('cerca') ? { no: 1 } : { yes: 0.5, no: 0.5 }
    if (goal) b.scored = has('gol_mano') ? { yes: 1 } : { no: 1 }
    return b
  }

  const actions = { agarre: 'hold', empujon: 'push', golpe: 'arm', pelo: 'violence', simulacion: 'simulation' } as const
  b.action = { [has('sin_disputa') ? 'violence' : (actions[r.about as keyof typeof actions] ?? 'challenge')]: 1 }
  if (has('cara') && r.about !== 'golpe') b.action = { arm: 1 }

  const clean = has('leve') || has('agarre_breve') || has('sin')
  b.contact = has('sin') ? { no: 1 } : clean ? { light: 1 } : { clear: 1 }
  b.impact = clean ? { no: 1 } : { yes: 1 }
  b.origin = has('buscado') ? { opponent: 1 } : has('mutuo') ? { both: 1 } : { offender: 1 }
  b.manner = has('fuerza')
    ? { excessive: 1 }
    : has('tem') || has('pelo_claro') || (has('cara') && has('claro'))
      ? { reckless: 1 }
      : clean || (has('balon') && !has('desc'))
        ? { fair: 1 }
        : { careless: 1 }
  b.ballFirst = has('balon') ? { yes: 1 } : has('nobalon') || has('arquero') ? { no: 1 } : { yes: 0.5, no: 0.5 }
  b.playingBall = { yes: 0.5, no: 0.5 }
  return b
}
