import { readLink, type LinkError } from '@doce/angles'
import * as ImagePicker from 'expo-image-picker'
import { Link, useRouter } from 'expo-router'
import Head from 'expo-router/head'
import { useState } from 'react'
import { Image, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native'
import { RULINGS, usePlay } from '../src/play'
import { COLOR, FONT, WIDE } from '../src/theme'
import { Button } from '../src/ui/button'
import { RulingRow } from '../src/ui/ruling'
import { Table, useWall, Zone } from '../src/ui/table'
import { Ask, Body, Sign, Small } from '../src/ui/text'

const LINK_ERROR: Record<LinkError, string> = {
  notALink: 'Eso no parece un enlace. Cópialo desde el botón Compartir del video.',
  unknownSite: 'Por ahora leo enlaces de YouTube, TikTok, Instagram, Facebook y X.',
  shortLink: 'Ese enlace es corto. Ábrelo y copia la dirección completa que sale arriba.',
  notAVideo: 'Ese enlace no lleva a un video. Abre el video y copia su dirección.',
}

export default function Home() {
  const router = useRouter()
  const play = usePlay()
  const wall = useWall()
  const wide = useWindowDimensions().width >= WIDE
  const [text, setText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)

  async function upload() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], allowsMultipleSelection: false, videoExportPreset: ImagePicker.VideoExportPreset.Passthrough })
    const file = picked.assets?.[0]
    if (!file) return
    void play.startFile(file.uri, file.fileName ?? 'Tu video')
    router.push('/jugada')
  }

  function paste() {
    const link = readLink(text)
    if (typeof link === 'string') return setProblem(LINK_ERROR[link])
    setProblem(null)
    play.startLink(link)
    router.push('/jugada')
  }

  function blank() {
    play.startBlank()
    router.push('/jugada')
  }

  const wrong = RULINGS.rulings.filter((r) => r.onField.wrong > r.onField.right)

  const cover = (
    <View style={[styles.cover, wide && styles.coverWide]}>
      <Image
        source={wide ? require('../assets/cover-wide.jpg') : require('../assets/cover-tall.jpg')}
        accessibilityLabel="Futbolín: un defensor de blanco y un delantero de granate llegan a la vez a la pelota, dentro del área"
        style={wide ? styles.photoWide : styles.photo}
        resizeMode="cover"
      />
      <View style={[styles.words, { paddingHorizontal: wall + 10 }, wide && styles.wordsWide]}>
        <Sign on="wall" style={wide && { fontSize: 78, lineHeight: 82 }}>¿Era penal?</Sign>
        <Body on="wall" style={styles.lead}>
          Sube la jugada. Marco los cuerpos cuadro a cuadro, te pregunto lo que el video no resuelve y te digo qué manda el reglamento y si el árbitro acertó.
        </Body>
        <Button onPress={upload}>Subir un video</Button>
        <View style={styles.paste}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={paste}
            placeholder="O pega un enlace del video"
            placeholderTextColor="#A9BCEB"
            aria-label="Enlace del video"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          <Button kind="plain" on="wall" onPress={paste}>Abrir</Button>
        </View>
        {problem && <Text role="alert" style={styles.problem}>{problem}</Text>}
        <Text role="link" onPress={blank} style={styles.blank}>No tengo el video, solo quiero calificarla</Text>
      </View>
    </View>
  )

  return (
    <Table top={cover}>
      <Head>
        <title>doce: ¿era penal?</title>
        <meta name="description" content="Sube una jugada de fútbol y mira qué manda el reglamento: penal, falta, tarjeta o nada, y si el árbitro acertó." />
      </Head>
      <Zone style={{ maxWidth: 680 }}>
        <Ask>¿Y cuánto acierta?</Ask>
        <Body>
          Con los hechos claros da la misma decisión que el panel oficial de la Premier League en 232 de 234 jugadas de esta temporada. Mirando solo el video, en cambio, acertó 1 de 5. Por eso pregunta.
        </Body>
        <Link href="/como-funciona" style={styles.more}>Cómo lo medí</Link>
      </Zone>
      <Zone>
        <Ask>{`${wrong.length} veces el panel dijo que el árbitro se equivocó`}</Ask>
        <Small>{`Premier League ${RULINGS.season}. Abre una y mira por qué.`}</Small>
        <View style={wide ? styles.columns : { gap: 16 }}>
          {wrong.slice(0, 6).map((r) => (
            <View key={r.id} style={wide && styles.column}>
              <RulingRow ruling={r} />
            </View>
          ))}
        </View>
        <Link href="/fallos" style={styles.more}>{`Ver los ${RULINGS.rulings.length} fallos`}</Link>
      </Zone>
    </Table>
  )
}

const styles = StyleSheet.create({
  cover: { backgroundColor: COLOR.wall },
  coverWide: { minHeight: 620, justifyContent: 'center' },
  photo: { width: '100%', height: undefined, aspectRatio: 0.98 },
  photoWide: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '66%', height: '100%' },
  words: { paddingTop: 20, paddingBottom: 30, gap: 14 },
  wordsWide: { width: '44%', maxWidth: 620, paddingVertical: 48, gap: 18 },
  lead: { maxWidth: 520 },
  paste: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center', maxWidth: 520 },
  input: { flexGrow: 1, flexBasis: 210, minHeight: 48, paddingHorizontal: 14, borderBottomWidth: 2, borderColor: COLOR.line, color: COLOR.line, fontFamily: FONT.text, fontSize: 17 },
  problem: { fontFamily: FONT.strong, fontSize: 15.5, lineHeight: 22, color: '#FFD9C2', maxWidth: 520 },
  blank: { fontFamily: FONT.strong, fontSize: 15.5, lineHeight: 30, color: COLOR.line, textDecorationLine: 'underline', alignSelf: 'flex-start' },
  more: { fontFamily: FONT.strong, fontSize: 17, lineHeight: 30, color: COLOR.wall, textDecorationLine: 'underline', alignSelf: 'flex-start' },
  columns: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 40, rowGap: 22 },
  column: { width: '46%', flexGrow: 1 },
})
