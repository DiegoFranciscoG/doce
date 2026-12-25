import type { Card, Restart } from './apply.ts'
import type { World } from './facts.ts'

/**
 * The situations of the 2026/27 criteria handbook of the Spanish federation, each with the facts it describes
 * and the decision it asks for. The wording is ours; the official text and its videos are at card.rfef.es.
 */
export interface Situation {
  code: string
  chapter: 'handball' | 'legs' | 'arms' | 'seriousFoulPlay' | 'violentConduct' | 'dogso'
  facts: Partial<World>
  expect: { restart?: Restart; card?: Card }
}

const chapters = {
  handball: 'penaltis-por-mano',
  legs: 'penaltis-disputas-piernas',
  arms: 'penaltis-acciones-brazos',
  seriousFoulPlay: 'tarjeta-roja-juego-brusco-grave',
  violentConduct: 'tarjeta-roja-conducta-violenta',
  dogso: 'dogso',
} as const

export const chapterUrl = (c: Situation['chapter']) => `https://www.card.rfef.es/manual/${chapters[c]}/`

const PEN = { restart: 'penalty' } as const
const NO = { restart: 'playOn', card: 'none' } as const
const YELLOW = { card: 'yellow' } as const
const RED = { card: 'red' } as const

const legs: Partial<World> = { action: 'challenge', contact: 'clear', impact: 'yes', ballFirst: 'no', manner: 'careless', origin: 'offender', playingBall: 'yes', place: 'area', chance: 'none' }
const hand: Partial<World> = { action: 'handball', deliberate: 'no', deflection: 'none', avoidable: 'no', place: 'area', chance: 'none' }
const grab: Partial<World> = { action: 'hold', contact: 'clear', impact: 'yes', origin: 'offender', place: 'area', chance: 'none' }
const push: Partial<World> = { ...grab, action: 'push' }
const strike: Partial<World> = { action: 'arm', contact: 'clear', origin: 'offender', place: 'area' }
const tackle: Partial<World> = { ...legs, place: 'outside' }
const off: Partial<World> = { action: 'violence', contact: 'clear', place: 'outside' }

type Row = [string, Partial<World>, Situation['expect']]

const rows: Record<Situation['chapter'], Row[]> = {
  handball: [
    ['MD.1', { ...hand, arm: 'unnatural', deliberate: 'yes' }, PEN],
    ['MD.2', { ...hand, arm: 'away', deliberate: 'yes' }, PEN],
    ['MA.1', { ...hand, arm: 'unnatural' }, PEN],
    ['MA.2', { ...hand, arm: 'unnatural' }, PEN],
    ['MA.3', { ...hand, arm: 'away', avoidable: 'yes' }, PEN],
    ['MA.4', { ...hand, arm: 'away', avoidable: 'yes' }, PEN],
    ['MA.5', { ...hand, arm: 'away', avoidable: 'yes' }, PEN],
    ['MA.6', { ...hand, arm: 'unnatural' }, PEN],
    ['MA.7', { ...hand, arm: 'unnatural' }, PEN],
    ['MA.8', { ...hand, arm: 'unnatural', avoidable: 'yes' }, PEN],
    ['MBP.1', { ...hand, arm: 'away', avoidable: 'yes', chance: 'obvious' }, { ...PEN, card: 'yellow' }],
    ['MBP.2', { ...hand, arm: 'away', deliberate: 'yes', chance: 'obvious' }, { ...PEN, card: 'red' }],
    ['MBP.3', { ...hand, arm: 'tucked', chance: 'obvious' }, NO],
    ['MTP.1', { ...hand, arm: 'away', avoidable: 'yes', chance: 'promising' }, { ...PEN, card: 'none' }],
    ['MTP.2', { ...hand, arm: 'unnatural', chance: 'promising' }, { ...PEN, card: 'none' }],
    ['MTP.3', { ...hand, arm: 'away', deliberate: 'yes', chance: 'promising' }, { ...PEN, card: 'yellow' }],
    ['MTP.4', { ...hand, arm: 'tucked', chance: 'promising' }, NO],
    ['MTP.5', { ...hand, arm: 'away', avoidable: 'no', chance: 'promising' }, NO],
    ['MR.1', { ...hand, arm: 'unnatural', deflection: 'clear' }, PEN],
    ['MR.2', { ...hand, arm: 'unnatural', deflection: 'slight' }, PEN],
    ['MR.3', { ...hand, arm: 'away', deflection: 'clear' }, NO],
    ['MR.4', { ...hand, arm: 'away', deflection: 'clear', chance: 'promising' }, PEN],
    ['MR.5', { ...hand, arm: 'tucked', deflection: 'clear' }, NO],
    ['MNAT.1', { ...hand, arm: 'natural' }, NO],
    ['MNAT.2', { ...hand, arm: 'tucked' }, NO],
    ['MNAT.3', { ...hand, arm: 'natural' }, NO],
    ['MNAT.4', { ...hand, arm: 'natural' }, NO],
    ['MNAT.5', { ...hand, arm: 'natural' }, NO],
    ['MNAT.6', { ...hand, arm: 'natural' }, NO],
    ['MNAT.7', { ...hand, arm: 'natural' }, NO],
    ['MNAT.8', { ...hand, arm: 'natural' }, NO],
    ['MAP.1', { ...hand, arm: 'natural', chance: 'promising' }, NO],
    ['MAP.2', { ...hand, arm: 'natural', deliberate: 'yes' }, PEN],
    ['MAP.3', { ...hand, arm: 'unnatural' }, PEN],
    ['MAP.4', { ...hand, arm: 'unnatural', avoidable: 'yes' }, PEN],
    ['MAP.5', { ...hand, arm: 'unnatural' }, PEN],
    ['PTB.1', { ...hand, arm: 'away', deflection: 'clear' }, NO],
    ['PTBC.1', { ...hand, arm: 'away', deflection: 'clear' }, NO],
    ['PTBC.2', { ...hand, arm: 'away', deflection: 'none', avoidable: 'yes' }, PEN],
    ['PTBC.3', { ...hand, arm: 'unnatural', deflection: 'clear' }, PEN],
    // The attacker pushed first, so the offence to judge is the push.
    ['MPOST.1', { ...push, side: 'attacking' }, { restart: 'directFreeKick', card: 'none' }],
    ['MPOST.2', { ...hand, arm: 'unnatural' }, PEN],
  ],
  legs: [
    ['CAEF.1', legs, PEN],
    ['CAEF.2', { ...legs, contact: 'light', impact: 'no', manner: 'fair' }, NO],
    ['CAEF.3', { action: 'simulation' }, { restart: 'indirectFreeKick', card: 'yellow' }],
    ['CT.1', { ...legs, manner: 'reckless' }, PEN],
    ['CT.2', { ...legs, impact: 'yes' }, PEN],
    ['CT.3', { ...legs, impact: 'no' }, NO],
    ['CT.4', { ...legs, manner: 'reckless' }, PEN],
    ['CT.5', { ...legs, impact: 'no' }, NO],
    ['CPOST.1', { ...legs, ballFirst: 'yes', manner: 'reckless' }, PEN],
    ['CPOST.2', { ...legs, ballFirst: 'yes', impact: 'yes' }, PEN],
    ['CPOST.3', { ...legs, ballFirst: 'yes', manner: 'fair', origin: 'both' }, NO],
    ['CPOST.4', { ...legs, ballFirst: 'yes', impact: 'no' }, NO],
    ['CPOST.5', { ...legs, ballFirst: 'yes', manner: 'reckless' }, PEN],
    ['CPOST.6', { ...legs, ballFirst: 'yes', impact: 'no' }, NO],
    ['FORT.1', { ...legs, manner: 'fair', impact: 'no', playingBall: 'no' }, NO],
    ['FORT.2', { ...legs, manner: 'fair', impact: 'no' }, NO],
    ['FORT.3', { ...legs, impact: 'yes' }, PEN],
    ['FORT.4', { ...legs, playingBall: 'no' }, PEN],
    ['PD.1', legs, PEN],
    ['PD.2', { ...legs, ballFirst: 'yes', impact: 'no', contact: 'light' }, NO],
    ['PD.3', { ...legs, ballFirst: 'yes', manner: 'reckless' }, PEN],
    ['PD.4', { ...legs, ballFirst: 'yes', impact: 'yes' }, PEN],
    ['PD.5', legs, PEN],
    ['PD.6', { action: 'simulation' }, { restart: 'indirectFreeKick', card: 'yellow' }],
    ['ESP.1', legs, PEN],
    ['ESP.2', legs, PEN],
    ['ESP.3', { ...legs, origin: 'opponent' }, NO],
    ['ESP.4', { ...legs, playingBall: 'no' }, PEN],
  ],
  arms: [
    ['AG.1', grab, PEN],
    ['AG.2', grab, PEN],
    ['AG.3', grab, PEN],
    ['AG.4', { ...grab, contact: 'light', impact: 'no' }, NO],
    ['AG.5', { ...grab, origin: 'both' }, NO],
    ['EMP.1', push, PEN],
    ['EMP.2', push, PEN],
    ['EMP.3', { ...push, contact: 'light', impact: 'no' }, NO],
    ['IUA.1', { ...strike, manner: 'reckless' }, PEN],
    ['IUA.2', { ...strike, manner: 'fair' }, NO],
    ['IUA.3', { ...strike, manner: 'careless', origin: 'opponent' }, NO],
    ['IUA.4', { ...strike, contact: 'light', manner: 'fair' }, NO],
    ['IUA.5', { ...strike, contact: 'light', manner: 'fair' }, NO],
  ],
  seriousFoulPlay: [
    ['ER.1', { ...tackle, manner: 'excessive' }, RED],
    ['ER.2', { ...tackle, manner: 'reckless' }, YELLOW],
    ['ER.3', { ...tackle, manner: 'excessive' }, RED],
    ['ER.4', { ...tackle, manner: 'excessive' }, RED],
    ['ER.5', { ...tackle, manner: 'excessive', playingBall: 'no' }, RED],
    ['ER.6', { ...tackle, manner: 'reckless', playingBall: 'no' }, YELLOW],
    ['EA.1', { ...tackle, manner: 'excessive' }, RED],
    ['EA.2', { ...tackle, manner: 'reckless' }, YELLOW],
    ['EA.3', { ...tackle, manner: 'reckless' }, YELLOW],
    ['CP.1', { ...tackle, ballFirst: 'yes', manner: 'excessive' }, RED],
    ['CP.2', { ...tackle, ballFirst: 'yes', manner: 'reckless' }, YELLOW],
    ['CP.3', { ...tackle, ballFirst: 'yes', manner: 'fair', origin: 'opponent' }, NO],
    ['SF.1', { ...tackle, manner: 'reckless' }, YELLOW],
    ['SF.2', { ...tackle, manner: 'careless' }, { card: 'none' }],
    ['SL.1', { ...tackle, manner: 'reckless' }, YELLOW],
    ['SL.2', { ...tackle, manner: 'excessive' }, RED],
    ['SL.3', { ...tackle, manner: 'excessive' }, RED],
    ['SL.4', { ...tackle, manner: 'careless', playingBall: 'no' }, { card: 'none' }],
    ['SL.5', { ...tackle, manner: 'excessive' }, RED],
    ['SL.6', { ...tackle, manner: 'reckless' }, YELLOW],
    ['CH.1', { ...tackle, manner: 'reckless' }, YELLOW],
    ['CH.2', { ...tackle, manner: 'excessive' }, RED],
    ['TI.1', { ...tackle, manner: 'excessive' }, RED],
    ['TI.2', { ...tackle, manner: 'reckless' }, YELLOW],
  ],
  violentConduct: [
    ['CV.1', { ...off, manner: 'excessive' }, RED],
    ['CV.2', { ...off, manner: 'excessive' }, RED],
    ['CV.3', { ...off, manner: 'excessive' }, RED],
    ['CV.4', { ...off, contact: 'no', manner: 'excessive' }, RED],
    ['CV.5', { ...off, manner: 'reckless' }, YELLOW],
    ['CV.6', { ...off, manner: 'reckless' }, YELLOW],
  ],
  dogso: [
    ['DOG.1', { ...grab, chance: 'obvious' }, RED],
    ['DOG.2', { ...legs, chance: 'obvious', playingBall: 'yes' }, YELLOW],
    ['DOG.3', { ...grab, chance: 'promising' }, YELLOW],
    ['DOG.4', { ...legs, chance: 'promising', playingBall: 'yes' }, { card: 'none' }],
  ],
}

export const SITUATIONS: Situation[] = (Object.keys(rows) as Situation['chapter'][]).flatMap((chapter) =>
  rows[chapter].map(([code, facts, expect]) => ({ code, chapter, facts, expect })),
)
