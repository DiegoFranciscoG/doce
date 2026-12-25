import { Linking, Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native'
import { COLOR, FONT, isWeb } from '../theme'

type Props = Omit<PressableProps, 'children' | 'style'> & { children: string; kind?: 'main' | 'plain'; on?: 'field' | 'wall' }

/** The main one looks like the rubber grip at the end of a rod. */
export function Button({ children, kind = 'main', on = 'field', disabled, ...rest }: Props) {
  return (
    <Pressable
      role="button"
      disabled={disabled}
      style={({ pressed, focused }: { pressed: boolean; focused?: boolean }) => [kind === 'main' ? styles.grip : styles.plain, on === 'wall' && kind === 'plain' && styles.plainWall, pressed && styles.down, focused && styles.focus, disabled && styles.off]}
      {...rest}
    >
      {kind === 'main' && (
        <View aria-hidden style={styles.ribs}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.rib} />
          ))}
        </View>
      )}
      <Text style={[styles.text, kind === 'main' ? styles.textMain : on === 'wall' ? styles.textWall : styles.textPlain]}>{children}</Text>
    </Pressable>
  )
}

/** A link inside a text. It opens outside the app. */
export function Out({ href, children }: { href: string; children: string }) {
  return (
    <Text role="link" {...(isWeb ? ({ href, hrefAttrs: { target: 'blank', rel: 'noopener' } } as object) : { onPress: () => Linking.openURL(href) })} style={styles.out}>
      {children}
    </Text>
  )
}

const styles = StyleSheet.create({
  grip: { minHeight: 54, paddingVertical: 14, paddingLeft: 34, paddingRight: 24, borderRadius: 27, backgroundColor: COLOR.rubber, justifyContent: 'center', alignSelf: 'flex-start' },
  ribs: { position: 'absolute', left: 14, top: 13, bottom: 13, flexDirection: 'row', gap: 3 },
  rib: { width: 2, borderRadius: 1, backgroundColor: '#4A4C58' },
  plain: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 18, borderRadius: 24, borderWidth: 2, borderColor: COLOR.ink, justifyContent: 'center', alignSelf: 'flex-start' },
  plainWall: { borderColor: COLOR.line },
  down: { transform: [{ translateY: 2 }] },
  focus: { outlineWidth: 3, outlineStyle: 'solid', outlineColor: '#FFD23F', outlineOffset: 2 },
  off: { opacity: 0.45 },
  text: { fontFamily: FONT.heavy, fontSize: 17, lineHeight: 22 },
  textMain: { color: COLOR.line },
  textPlain: { color: COLOR.ink },
  textWall: { color: COLOR.line },
  out: { fontFamily: FONT.strong, color: COLOR.wall, textDecorationLine: 'underline' },
})
