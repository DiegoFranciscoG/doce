import { Link, usePathname } from 'expo-router'
import { Children, type ReactNode } from 'react'
import { ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { COLOR, FONT, WIDE } from '../theme'
import { useWidth } from '../width'

/** Width of the lacquered walls at both sides. The rods go through them. */
export const useWall = () => (useWidth() >= WIDE ? 28 : 10)

const PLACES = [
  { href: '/', name: 'Calificar' },
  { href: '/fallos', name: 'Fallos oficiales' },
  { href: '/reglas', name: 'Reglas' },
] as const

/** The table seen from above: blue walls around the field where everything happens. */
export function Table({ children, top }: { children: ReactNode; top?: ReactNode }) {
  const wall = useWall()
  const inset = useSafeAreaInsets()
  const path = usePathname()
  return (
    <View style={styles.page}>
      <View style={[styles.bar, { paddingTop: inset.top + 10, paddingHorizontal: wall + 10 }]}>
        <Link href="/" style={styles.name}>doce</Link>
        <View role="navigation" style={styles.nav}>
          {PLACES.map((p) => {
            const here = p.href === '/' ? path === '/' || path === '/jugada' : path.startsWith(p.href)
            return (
              <Link key={p.href} href={p.href} aria-current={here ? 'page' : undefined} style={[styles.place, here && styles.here]}>
                {p.name}
              </Link>
            )
          })}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        {top}
        <View role="main" style={[styles.field, { borderLeftWidth: wall, borderRightWidth: wall }]}>
          <View style={styles.inner}>{children}</View>
        </View>
        <View style={[styles.foot, { paddingBottom: inset.bottom + 22, paddingHorizontal: wall + 10 }]}>
          <Text style={styles.footText}>
            doce no es un árbitro ni representa a ninguna liga. Aplica el reglamento a lo que se ve y a lo que respondes.
          </Text>
          <View style={styles.footLinks}>
            <Link href="/como-funciona" style={styles.footLink}>Cómo funciona y cuánto acierta</Link>
            <Link href="/privacidad" style={styles.footLink}>Privacidad</Link>
            <Link href="/condiciones" style={styles.footLink}>Condiciones</Link>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}

/** One stretch of the field. The rods inside mark where each one starts and ends, so it has no box of its own. */
export function Zone({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.zone, style]}>{children}</View>
}

/** Things to read one after the other: two by two where they fit. */
export function Pairs({ children }: { children: ReactNode }) {
  const wide = useWidth() >= WIDE
  return (
    <View style={wide ? styles.pairs : styles.list}>
      {Children.map(children, (child) => <View style={wide && styles.half}>{child}</View>)}
    </View>
  )
}

const styles = StyleSheet.create({
  pairs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '6%' as unknown as number, rowGap: 26 },
  half: { width: '47%' },
  list: { gap: 22 },
  page: { flex: 1, backgroundColor: COLOR.wall },
  bar: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: 6, paddingBottom: 10, backgroundColor: COLOR.wall },
  name: { fontFamily: FONT.sign, fontSize: 27, lineHeight: 36, color: COLOR.line },
  nav: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  place: { fontFamily: FONT.strong, fontSize: 15.5, lineHeight: 30, color: '#C9D8F5' },
  here: { color: COLOR.line, textDecorationLine: 'underline' },
  field: { flexGrow: 1, backgroundColor: COLOR.field, borderColor: COLOR.wall },
  inner: { width: '100%', maxWidth: 1180, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 28, gap: 40 },
  zone: { gap: 12 },
  foot: { backgroundColor: COLOR.wall, paddingTop: 20, gap: 10 },
  footText: { fontFamily: FONT.text, fontSize: 14.5, lineHeight: 21, color: '#C9D8F5', maxWidth: 620 },
  footLinks: { flexDirection: 'row', flexWrap: 'wrap', gap: 20 },
  footLink: { fontFamily: FONT.strong, fontSize: 14.5, lineHeight: 30, color: COLOR.line, textDecorationLine: 'underline' },
})
