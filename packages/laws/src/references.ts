/** Where each rule can be read. The text is a paraphrase; the wording that counts is behind the link. */
export interface Reference {
  id: string
  title: string
  says: string
  source: string
  url: string
}

const IFAB = 'IFAB, Reglas de Juego 2026/27'
const LAW12 = 'https://www.theifab.com/laws/latest/fouls-and-misconduct/'
const LAW14 = 'https://www.theifab.com/laws/latest/the-penalty-kick/'
const CARD = 'https://www.card.rfef.es/manual/'

const list = [
  ['contact', 'Regla 12.1, infracciones con contacto', 'Entrar, cargar, empujar, golpear o derribar a un rival es falta cuando se hace de forma imprudente, temeraria o con fuerza excesiva. No todo contacto es falta.', IFAB, LAW12],
  ['careless', 'Regla 12.1, imprudente', 'Falta de atención o de precaución al disputar. Es falta, pero no lleva tarjeta por sí sola.', IFAB, LAW12],
  ['reckless', 'Regla 12.1, temeraria', 'Jugar sin tener en cuenta el peligro para el rival. Lleva tarjeta amarilla.', IFAB, LAW12],
  ['excessive', 'Regla 12.3, juego brusco grave', 'Usar fuerza excesiva o poner en peligro la integridad del rival. Lleva tarjeta roja, aunque se haya tocado antes la pelota.', IFAB, LAW12],
  ['violent', 'Regla 12.3, conducta violenta', 'Golpear o intentar golpear con fuerza excesiva a alguien sin disputar la pelota. Lleva tarjeta roja.', IFAB, LAW12],
  ['hold', 'Regla 12.1, sujetar', 'Sujetar a un rival es falta cuando el contacto le impide moverse. Si empieza fuera y sigue dentro del área, es penal.', IFAB, LAW12],
  ['handball', 'Regla 12.1, mano', 'Es mano tocar la pelota a propósito, o con el brazo en una posición que agranda el cuerpo sin que el movimiento la justifique.', IFAB, LAW12],
  ['handballNot', 'Regla 12.1, mano que no se castiga', 'No todo toque con el brazo es falta. El brazo empieza en la parte baja de la axila: el hombro no cuenta.', IFAB, LAW12],
  ['handballGoal', 'Regla 12.1, mano y gol', 'Quien toca la pelota con el brazo no puede marcar de inmediato, aunque haya sido sin querer.', IFAB, LAW12],
  ['penalty', 'Regla 14, penal', 'Una falta de tiro libre directo dentro del área propia, con la pelota en juego, es penal.', IFAB, LAW14],
  ['dogso', 'Regla 12.4, ocasión manifiesta de gol', 'Cortar un gol o una ocasión clara lleva roja. Si hay penal y el defensor intentaba jugar la pelota, baja a amarilla.', IFAB, LAW12],
  ['spa', 'Regla 12.4, ataque prometedor', 'Cortar un ataque prometedor lleva amarilla. Si hay penal y el defensor intentaba jugar la pelota, no hay tarjeta.', IFAB, LAW12],
  ['simulation', 'Regla 12.3, simular', 'Fingir una falta es conducta antideportiva: amarilla y tiro libre indirecto para el otro equipo.', IFAB, LAW12],
  ['second', 'Regla 12.3, segunda amarilla', 'La segunda amonestación en el mismo partido es expulsión.', IFAB, LAW12],
  ['dead', 'Regla 12, pelota en juego', 'Solo hay tiro libre o penal si la pelota estaba en juego. Las tarjetas sí se pueden mostrar.', IFAB, LAW12],
  ['afterBall', 'Contacto después de jugar la pelota', 'Tocar antes la pelota no borra la falta si después se derriba al rival y ya no puede seguir la jugada.', 'RFEF, manual de criterios 2026/27', CARD + 'penaltis-disputas-piernas/'],
  ['deflectionRfef', 'Mano tras un rebote, en España', 'Si el brazo estaba en posición claramente antinatural, el rebote no la perdona.', 'RFEF, manual de criterios 2026/27', CARD + 'penaltis-por-mano/'],
  ['deflectionPremier', 'Mano tras un rebote, en Inglaterra', 'Un desvío muy claro que cambia el camino de la pelota pesa más que la posición del brazo.', 'Premier League, guía de competición 2026/27, páginas 70 a 77', 'https://resources.premierleague.pulselive.com/premierleague/document/2026/08/19/84747a4b-b2bd-45a3-90ce-20ec2ef68b61/Premier-League-and-Pro-Ref-Competition-Guidance-Handbook-2026-27.pdf'],
  ['var', 'Escala de intervención del VAR', 'De 1 a 3 la decisión es correcta, de 4 a 8 es interpretable y solo 9 y 10 son error claro, obvio y manifiesto.', 'RFEF, manual VAR 2026/27', CARD + 'manual-var/'],
] as const

export type ReferenceId = (typeof list)[number][0]

export const REFERENCES = Object.fromEntries(
  list.map(([id, title, says, source, url]) => [id, { id, title, says, source, url }]),
) as Record<ReferenceId, Reference>
