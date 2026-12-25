import type { Call, Card, FactName, Option, Restart, Review } from '@doce/laws'
import type { Observation, Part } from '@doce/vision'
import type { CallKind, OfficialRuling } from '@doce/rulings'
import type { Stop } from './ui/rod'

export interface Question {
  ask: string
  hint?: string
  stops: Stop<string>[]
}

const q = (ask: string, stops: Record<string, string>, hint?: string): Question => ({ ask, stops: Object.entries(stops).map(([value, label]) => ({ value, label })), ...(hint ? { hint } : {}) })

/** Each fact of the rulebook, asked the way a fan would. */
export const QUESTIONS: Record<FactName, Question> = {
  place: q('¿Dónde fue?', { area: 'Dentro del área', outside: 'Fuera' }, 'Pisar la línea ya es estar dentro. Vale el lugar del contacto, no el de la caída.'),
  action: q(
    '¿Qué pasó?',
    { challenge: 'Entrada o choque', hold: 'Lo agarró', push: 'Lo empujó', handball: 'Mano', arm: 'Golpe con el brazo', violence: 'Agresión', simulation: 'Se tiró', none: 'Nada' },
    'Agresión es pegarle a alguien sin disputar la pelota.',
  ),
  contact: q('¿Lo tocó?', { no: 'No', light: 'Un roce', clear: 'Sí, claro' }),
  impact: q('¿Eso le cortó la jugada?', { yes: 'Lo frenó o lo tumbó', no: 'Pudo seguir' }),
  ballFirst: q('¿Quién llegó antes a la pelota?', { yes: 'El que entró', no: 'El que recibió' }, 'Tocar la pelota primero ayuda, pero no perdona una entrada peligrosa.'),
  manner: q(
    '¿Cómo entró?',
    { fair: 'Limpio', careless: 'Con descuido', reckless: 'Temerario', excessive: 'Con fuerza excesiva' },
    'Temerario: no midió el peligro para el otro. Fuerza excesiva: pudo lesionarlo.',
  ),
  origin: q('¿Quién buscó el contacto?', { offender: 'El que entró', both: 'Los dos', opponent: 'El que cayó' }),
  playingBall: q('¿Iba a la pelota?', { yes: 'Sí, la disputaba', no: 'No, iba al jugador' }),
  side: q('¿Quién lo hizo?', { defending: 'El que defendía', attacking: 'El que atacaba' }),
  chance: q('¿Qué le quitó al rival?', { none: 'Nada claro', promising: 'Un buen ataque', obvious: 'Un gol casi hecho' }, 'Gol casi hecho: de frente al arco, cerca, con la pelota controlada y sin más defensas.'),
  arm: q(
    '¿Dónde tenía el brazo?',
    { shoulder: 'Le dio en el hombro', tucked: 'Pegado al cuerpo', natural: 'Donde lo lleva la carrera', away: 'Algo separado', unnatural: 'Abierto, tapando' },
    'El hombro no cuenta como brazo: empieza donde termina la axila.',
  ),
  deliberate: q('¿Fue a propósito?', { yes: 'Sí', no: 'No' }),
  deflection: q('¿La pelota venía de un rebote?', { none: 'No', slight: 'Apenas rozó', clear: 'Sí, cambió de rumbo' }),
  avoidable: q('¿Pudo quitar el brazo?', { yes: 'Tuvo tiempo', no: 'Le quedó encima' }),
  scored: q('¿Metió el gol enseguida con esa mano?', { yes: 'Sí', no: 'No' }),
  goalkeeper: q('¿Era el arquero en su área?', { yes: 'Sí', no: 'No' }),
  booked: q('¿Ya tenía amarilla?', { yes: 'Sí', no: 'No' }),
  live: q('¿La pelota estaba en juego?', { yes: 'Sí', no: 'No' }),
}

export const answerText = (fact: FactName, value: string) => QUESTIONS[fact].stops.find((s) => s.value === value)?.label ?? value

export const RESTARTS: Stop<Restart>[] = [
  { value: 'playOn', label: 'Dejó seguir' },
  { value: 'directFreeKick', label: 'Falta' },
  { value: 'penalty', label: 'Penal' },
]
export const CARDS: Stop<Card>[] = [
  { value: 'none', label: 'Sin tarjeta' },
  { value: 'yellow', label: 'Amarilla' },
  { value: 'red', label: 'Roja' },
]

const CARD_TAIL: Record<Card, string> = { none: '', yellow: ' y amarilla', red: ' y roja' }

/** The decision, as it would be said out loud. */
export function decision(o: Pick<Option, 'restart' | 'card' | 'against'>): string {
  if (o.restart === 'penalty') return `Penal${CARD_TAIL[o.card]}`
  if (o.restart === 'indirectFreeKick') return 'Simuló: amarilla y falta en contra'
  if (o.restart === 'directFreeKick') return `Falta${o.against === 'attacking' ? ' del que ataca' : ''}${CARD_TAIL[o.card]}`
  return o.card === 'none' ? 'Siga, no es falta' : `Sin falta, pero${o.card === 'red' ? ' roja' : ' amarilla'}`
}

export function callText(c: Call): string {
  const r = RESTARTS.find((x) => x.value === c.restart)?.label
  const card = c.card === 'yellow' ? 'amarilla' : c.card === 'red' ? 'roja' : null
  return [r, card].filter(Boolean).join(' con ') || 'No se sabe'
}

export function reviewTitle(r: Review): string {
  if (r.band === 'green') return 'Bien pitada'
  if (r.band === 'orange') return 'Se puede discutir'
  return 'Mal pitada'
}

export function reviewText(r: Review): string {
  if (r.band === 'green') return 'Lo que cobró el árbitro es lo que mandan las reglas con esos hechos.'
  if (r.band === 'orange') return 'Hay argumentos para los dos lados. En esta franja el VAR deja la decisión del campo.'
  return r.reviewable ? 'Es un error claro. En una jugada así el VAR debe llamar al árbitro.' : 'Es un error, pero el VAR no revisa faltas fuera del área ni amarillas.'
}

const PART: Record<Part, string> = { head: 'la cabeza', torso: 'el tronco', arm: 'el brazo', hand: 'el antebrazo', thigh: 'el muslo', shin: 'la canilla', foot: 'el pie' }
const percent = (v: number) => `${Math.round(v * 100)} %`
export const seconds = (t: number) => `${t.toFixed(2).replace('.', ',')} s`

/** What the video shows, with its limits said in the same breath. */
export function observation(o: Observation): string {
  const [a, b] = o.parts ?? ['foot', 'foot']
  switch (o.id) {
    case 'contact':
      return `En ${seconds(o.time!)} se juntan ${PART[a]} de uno y ${PART[b]} del otro. Desde esta cámara no se sabe si se tocan o si uno tapa al otro.`
    case 'noContact':
      return `Lo más cerca que están es a unos ${o.value} cm, en ${seconds(o.time!)}.`
    case 'fall':
      return `Después del cruce, uno queda inclinado ${o.value} grados: se cae o se tira.`
    case 'slide':
      return 'Uno llega barriéndose, con el cuerpo ya en el piso.'
    case 'ballFirst':
      return 'El que entra tiene el pie más cerca de la pelota antes del cruce.'
    case 'armBall':
      return `La pelota pasa pegada a un brazo que está a ${o.value} grados del cuerpo.`
    case 'high':
      return `El que entra llega con ${PART[a]} a la altura de ${PART[b]} del rival.`
    case 'grab':
      return 'Uno tiene el brazo encima del otro.'
    case 'far':
      return `Los jugadores se ven muy lejos: solo pude leer los dos cuerpos en ${o.value} % de los cuadros. Lo que sigue depende de tus respuestas.`
  }
}

const KIND: Record<CallKind, [right: string, wrong: string]> = {
  penaltyGiven: ['Pitó penal, y era', 'Pitó penal, y no era'],
  penaltyNotGiven: ['No pitó penal, y no era', 'No pitó penal, y sí era'],
  redGiven: ['Sacó roja, y era', 'Sacó roja, y no era'],
  redNotGiven: ['No sacó roja, y no era', 'No sacó roja, y sí era'],
  secondYellow: ['Segunda amarilla, y era', 'Segunda amarilla, y no era'],
  goalGiven: ['Dio el gol, y valía', 'Dio el gol, y no valía'],
  goalDisallowed: ['Anuló el gol, y estaba bien', 'Anuló el gol, y valía'],
}

/** What the referee did and what the panel said, in one line. */
export function rulingTitle(r: OfficialRuling): string {
  return KIND[r.call][r.onField.right > r.onField.wrong ? 0 : 1]
}

export const votes = (r: OfficialRuling) => {
  const [a, b] = [Math.max(r.onField.right, r.onField.wrong), Math.min(r.onField.right, r.onField.wrong)]
  return b === 0 ? 'Voto unánime del panel' : `El panel votó ${a} a ${b}`
}

export const share = percent
