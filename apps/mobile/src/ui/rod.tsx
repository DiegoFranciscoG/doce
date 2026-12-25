import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType, type LayoutChangeEvent } from 'react-native'
import { COLOR, FONT, isWeb, STEEL } from '../theme'
import { PLAYERS, type KitName } from './kits'

export const ROD = 11
const PLAYER = { width: 58, height: 100 }
/** Where the rod goes through the chest of the player, from the top of the picture. */
const CHEST = 0.378

/** A steel bar. It crosses the walls of the table, so it is wider than what holds it. */
export function Bar({ overhang = 0 }: { overhang?: number }) {
  return (
    <View aria-hidden style={[styles.bar, { left: -overhang, right: -overhang }]}>
      {STEEL.map((c, i) => (
        <View key={c} style={{ flex: i === 2 ? 0.6 : 1, backgroundColor: c }} />
      ))}
    </View>
  )
}

/** True when the person asked their device for less movement. */
export function useStillness(): boolean {
  const [still, setStill] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setStill, () => {})
    const s = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill)
    return () => s.remove()
  }, [])
  return still
}

export interface Stop<T extends string> {
  value: T
  label: string
}

interface RodProps<T extends string> {
  /** Read aloud by screen readers in place of the picture. */
  name: string
  stops: Stop<T>[]
  value: T | null
  onChange: (value: T) => void
  kit?: KitName
  overhang?: number
}

/** The options of a question are places along a rod. Choosing one slides the wooden player there. */
export function Rod<T extends string>({ name, stops, value, onChange, kit = 'blue', overhang = 0 }: RodProps<T>) {
  const [width, setWidth] = useState(0)
  const chosen = stops.findIndex((s) => s.value === value)
  const x = useRef(new Animated.Value(-PLAYER.width)).current
  const tilt = useRef(new Animated.Value(0)).current
  const still = useStillness()
  const slot = width / stops.length

  useEffect(() => {
    if (!width) return
    const to = chosen < 0 ? -PLAYER.width - overhang : slot * (chosen + 0.5) - PLAYER.width / 2
    if (still) {
      x.setValue(to)
      return
    }
    Animated.parallel([
      Animated.timing(x, { toValue: to, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: !isWeb }),
      Animated.sequence([
        Animated.timing(tilt, { toValue: 1, duration: 140, useNativeDriver: !isWeb }),
        Animated.spring(tilt, { toValue: 0, friction: 4, tension: 60, useNativeDriver: !isWeb }),
      ]),
    ]).start()
  }, [chosen, width, slot, still, overhang, x, tilt])

  return (
    <View role="radiogroup" aria-label={name} style={styles.rod} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.track}>
        <Bar overhang={overhang} />
        {stops.map((s, i) => (
          <View key={s.value} aria-hidden style={[styles.mark, { left: `${((i + 0.5) / stops.length) * 100}%` }]} />
        ))}
        {chosen < 0 &&
          stops.map((s, i) => (
            // Shadows of where the player could stand, so that an empty rod asks to be moved.
            <Image key={s.value} aria-hidden source={PLAYERS.white as ImageSourcePropType} tintColor={COLOR.ink} style={[PLAYER, styles.ghost, { left: `${((i + 0.5) / stops.length) * 100}%` }]} />
          ))}
        {width > 0 && (
          <Animated.View
            aria-hidden
            style={[styles.player, { opacity: chosen < 0 ? 0 : 1, transform: [{ translateX: x }, { rotate: tilt.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '7deg'] }) }] }]}
          >
            <Image source={PLAYERS[kit] as ImageSourcePropType} style={PLAYER} />
          </Animated.View>
        )}
      </View>
      <View style={styles.stops}>
        {stops.map((s) => {
          const on = s.value === value
          return (
            <Pressable
              key={s.value}
              role="radio"
              aria-checked={on}
              aria-label={s.label}
              onPress={() => onChange(s.value)}
              style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [styles.stop, focused && styles.focus, pressed && styles.pressed]}
            >
              <Text style={[styles.label, on && styles.on]}>{s.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Splits many options over several rods, like the rows of a table. */
export function Rods<T extends string>({ stops, perRod, ...rest }: RodProps<T> & { perRod: number }) {
  const rows = Math.ceil(stops.length / perRod)
  const size = Math.ceil(stops.length / rows)
  return (
    <View style={{ gap: 6 }}>
      {Array.from({ length: rows }, (_, r) => (
        <Rod key={r} {...rest} stops={stops.slice(r * size, (r + 1) * size)} />
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', height: ROD, top: PLAYER.height * CHEST - ROD / 2, overflow: 'hidden' },
  rod: { width: '100%' },
  track: { height: PLAYER.height },
  mark: { position: 'absolute', top: PLAYER.height * CHEST - ROD, height: ROD * 2, width: 5, marginLeft: -2.5, backgroundColor: COLOR.rubber, borderRadius: 2 },
  player: { position: 'absolute', left: 0, top: 0, ...PLAYER },
  ghost: { position: 'absolute', top: 0, marginLeft: -PLAYER.width / 2, opacity: 0.1 },
  // The whole column answers to the finger, the rod included.
  stops: { flexDirection: 'row', marginTop: -PLAYER.height },
  stop: { flex: 1, minHeight: PLAYER.height + 46, paddingTop: PLAYER.height + 2, paddingHorizontal: 4, alignItems: 'center', borderRadius: 4 },
  focus: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: COLOR.wall },
  pressed: { opacity: 0.7 },
  label: { fontFamily: FONT.text, fontSize: 15.5, lineHeight: 20, textAlign: 'center', color: COLOR.ink },
  on: { fontFamily: FONT.heavy },
})
