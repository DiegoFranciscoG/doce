import type { Lab } from '@doce/vision'

export const PLAYERS = {
  white: require('../../assets/table/player-white.png'),
  black: require('../../assets/table/player-black.png'),
  grey: require('../../assets/table/player-grey.png'),
  red: require('../../assets/table/player-red.png'),
  wine: require('../../assets/table/player-wine.png'),
  orange: require('../../assets/table/player-orange.png'),
  yellow: require('../../assets/table/player-yellow.png'),
  green: require('../../assets/table/player-green.png'),
  sky: require('../../assets/table/player-sky.png'),
  blue: require('../../assets/table/player-blue.png'),
  navy: require('../../assets/table/player-navy.png'),
  purple: require('../../assets/table/player-purple.png'),
  pink: require('../../assets/table/player-pink.png'),
}

export type KitName = keyof typeof PLAYERS

/** The same paints in Lab, to find the wooden player that wears the colour seen in the video. */
const PAINT: Record<KitName, Lab> = {
  white: [95, 0, 4],
  black: [10, 0, -2],
  grey: [60, 0, -4],
  red: [42, 64, 40],
  wine: [26, 42, 14],
  orange: [64, 38, 62],
  yellow: [82, 4, 76],
  green: [46, -42, 24],
  sky: [71, -10, -31],
  blue: [33, 26, -66],
  navy: [16, 12, -32],
  purple: [27, 38, -38],
  pink: [70, 42, -4],
}

/** The wooden player closest to a shirt. Television washes colours out, so the hue weighs more than how strong it is. */
export function kitFor(shirt: Lab | null, fallback: KitName): KitName {
  if (!shirt) return fallback
  let best = fallback
  let least = Infinity
  for (const [name, p] of Object.entries(PAINT) as [KitName, Lab][]) {
    const strong = Math.hypot(shirt[1], shirt[2])
    const paint = Math.hypot(p[1], p[2])
    const k = strong > 14 && paint > 0 ? Math.min(2, paint / strong) : 1
    const d = Math.hypot((shirt[0] - p[0]) * 0.6, shirt[1] * k - p[1], shirt[2] * k - p[2]) + (strong > 14 && paint < 10 ? 25 : 0)
    if (d < least) [best, least] = [name, d]
  }
  return best
}
