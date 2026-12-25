import type { Band } from '@doce/laws'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native'
import { isWeb } from '../theme'
import { Bar, ROD, useStillness } from './rod'

const BEAD: Record<Band | 'bone', ImageSourcePropType> = {
  bone: require('../../assets/table/bead-bone.png'),
  green: require('../../assets/table/bead-green.png'),
  orange: require('../../assets/table/bead-orange.png'),
  red: require('../../assets/table/bead-red.png'),
}

const COUNT = 10

/** The scoreboard of the table: ten beads on a rod. As many as the level says are pushed to the left. */
export function Beads({ level, band, overhang = 0 }: { level: number; band: Band; overhang?: number }) {
  const [width, setWidth] = useState(0)
  const size = Math.min(44, (width || 330) / (COUNT + 2.4))
  return (
    <View role="img" aria-label={`Nivel ${level} de ${COUNT}`} style={[styles.row, { height: size * 1.45 }]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: size * 0.725 - 38.5, height: 80 }}>
        <Bar overhang={overhang} />
      </View>
      {width > 0 && Array.from({ length: COUNT }, (_, i) => <Bead key={i} index={i} counted={i < level} band={band} size={size} width={width} />)}
    </View>
  )
}

function Bead({ index, counted, band, size, width }: { index: number; counted: boolean; band: Band; size: number; width: number }) {
  const rest = width - (COUNT - index) * size
  const to = counted ? index * size : rest
  const x = useRef(new Animated.Value(rest)).current
  const still = useStillness()
  useEffect(() => {
    if (still) return x.setValue(to)
    Animated.timing(x, { toValue: to, duration: 420, delay: counted ? index * 55 : 0, easing: Easing.out(Easing.quad), useNativeDriver: !isWeb }).start()
  }, [to, counted, index, x, still])
  return (
    <Animated.View style={[styles.bead, { transform: [{ translateX: x }] }]}>
      <Image source={BEAD[counted ? band : 'bone']} style={{ width: size * 1.32, height: size * 1.45, marginLeft: -size * 0.16 }} />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  row: { width: '100%', marginVertical: 6, minHeight: ROD * 3 },
  bead: { position: 'absolute', left: 0, top: 0 },
})
