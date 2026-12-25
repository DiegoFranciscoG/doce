import { StyleSheet, Text, type TextProps } from 'react-native'
import { COLOR, FONT } from '../theme'

type Props = TextProps & { on?: 'field' | 'wall' }

const make = (name: keyof typeof styles, heading?: 1 | 2 | 3) =>
  function Styled({ style, on = 'field', ...rest }: Props) {
    return <Text {...(heading ? { role: 'heading' as const, 'aria-level': heading } : null)} style={[styles[name], on === 'wall' && styles.wall, style]} {...rest} />
  }

const styles = StyleSheet.create({
  sign: { fontFamily: FONT.sign, fontSize: 52, lineHeight: 56, color: COLOR.ink },
  title: { fontFamily: FONT.sign, fontSize: 27, lineHeight: 33, color: COLOR.ink },
  ask: { fontFamily: FONT.heavy, fontSize: 21, lineHeight: 27, color: COLOR.ink },
  body: { fontFamily: FONT.text, fontSize: 17, lineHeight: 25, color: COLOR.ink },
  strong: { fontFamily: FONT.strong, fontSize: 17, lineHeight: 25, color: COLOR.ink },
  small: { fontFamily: FONT.text, fontSize: 14.5, lineHeight: 20, color: COLOR.inkSoft },
  wall: { color: COLOR.line },
})

export const Sign = make('sign', 1)
export const Title = make('title', 2)
export const Ask = make('ask', 3)
export const Body = make('body')
export const Strong = make('strong')
export const Small = make('small')
