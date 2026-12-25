import { Platform } from 'react-native'

/** Named after the parts of the table. Green, orange and red are only for the beads of the scoreboard. */
export const COLOR = {
  wall: '#16307F',
  wallEdge: '#0D1F5A',
  field: '#CFE2F1',
  fieldDeep: '#A9CCE6',
  line: '#F7F8F3',
  ink: '#0C1A45',
  inkSoft: '#3F4D78',
  bone: '#F3F0E4',
  wood: '#C98F55',
  rubber: '#1C1D24',
  green: '#1B7F49',
  orange: '#C45F05',
  red: '#C01C2B',
} as const

export const FONT = {
  sign: 'DelaGothicOne_400Regular',
  text: 'SchibstedGrotesk_400Regular',
  strong: 'SchibstedGrotesk_600SemiBold',
  heavy: 'SchibstedGrotesk_800ExtraBold',
} as const

/** From steel in shadow to its highlight and back, top to bottom. */
export const STEEL = ['#8592A5', '#DDE4EC', '#FBFCFE', '#C6CFDB', '#97A3B4', '#68758A'] as const

export const WIDE = 980
export const isWeb = Platform.OS === 'web'
