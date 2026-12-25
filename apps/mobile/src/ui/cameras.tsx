import { NETWORKS, searches, searchPage, type NetworkId, type Play as Wanted } from '@doce/angles'
import * as ImagePicker from 'expo-image-picker'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { findAngles, hasApi, type Angles } from '../api'
import { usePlay } from '../play'
import { Button, Out } from './button'
import { Embed } from './embed'
import { Zone } from './table'
import { Ask, Body, Small, Strong } from './text'

const YOUTUBE: Record<Angles['youtube'], string | null> = {
  ok: null,
  off: 'La búsqueda dentro de la app no está encendida. Abre YouTube con las palabras ya puestas.',
  spent: 'Por hoy se acabaron las búsquedas que YouTube regala. Abre YouTube con las palabras ya puestas.',
  failed: 'YouTube no respondió. Abre YouTube con las palabras ya puestas.',
}

/** Other videos of the same play: some found here, the rest on each network's own search page. */
export function CameraSearch() {
  const play = usePlay()
  const { match, facts, extras } = play
  const [state, setState] = useState<'idle' | 'busy' | 'done'>('idle')
  const [found, setFound] = useState<Angles | null>(null)
  const [watching, setWatching] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const what: Wanted['what'] = facts.action === 'handball' ? 'handball' : facts.place === 'area' ? 'penalty' : 'foul'
  const wanted: Wanted = { home: match.home, away: match.away, what, ...(match.date ? { date: match.date } : {}), ...(match.country ? { country: match.country } : {}) }
  const words = match.home ? searches(wanted)[0]! : ''

  async function search() {
    setState('busy')
    setFound(hasApi ? await findAngles({ home: match.home, away: match.away, date: match.date, what, country: match.country }).catch(() => null) : null)
    setState('done')
  }

  async function addFile() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] })
    const file = picked.assets?.[0]
    if (!file) return
    setReading(true)
    setProblem(null)
    await play.addCamera(file.uri, file.fileName ?? 'Otra cámara').catch(() => setProblem('Ese video no se pudo leer. Prueba con un archivo MP4.'))
    setReading(false)
  }

  return (
    <Zone>
      <Ask>Mírala desde otra cámara</Ask>
      {!match.home ? (
        <Body>Elige arriba el partido y busco otros videos de la jugada.</Body>
      ) : state !== 'done' ? (
        <>
          <Body>{`Busco «${words}» en videos publicados desde el día del partido.`}</Body>
          <Button onPress={search} disabled={state === 'busy'}>{state === 'busy' ? 'Buscando' : 'Buscar otras cámaras'}</Button>
        </>
      ) : (
        <>
          {found?.videos.map((v) => (
            <View key={v.id} style={styles.video}>
              {watching === v.id && <Embed src={v.embed} link={v.url} title={v.title} />}
              <Strong>{v.title}</Strong>
              <Small>{`${v.channel}. Coinciden el título y la fecha. Nadie ha comprobado que sea la misma jugada: míralo tú.`}</Small>
              {watching !== v.id && <Button kind="plain" onPress={() => setWatching(v.id)}>Ver aquí</Button>}
            </View>
          ))}
          {found?.youtube === 'ok' && found.videos.length === 0 && <Body>YouTube no tiene nada que coincida con el partido y la fecha.</Body>}
          <Body>{(found ? YOUTUBE[found.youtube] : YOUTUBE.off) ?? 'En las demás redes la búsqueda se abre en su propia página:'}</Body>
          {(Object.keys(NETWORKS) as NetworkId[])
            .filter((id) => id !== 'youtube' || found?.youtube !== 'ok')
            .map((id) => (
              <View key={id}>
                <Out href={searchPage(id, words)}>{`Buscar en ${NETWORKS[id].name}`}</Out>
                <Small>{NETWORKS[id].why}</Small>
              </View>
            ))}
        </>
      )}

      {play.study && (
        <>
          <Body>Si tienes otro archivo de la misma jugada, súbelo: leo los cuerpos también desde ahí y junto lo que muestran las dos cámaras.</Body>
          <Button kind="plain" onPress={addFile} disabled={reading}>{reading ? 'Leyendo la otra cámara' : 'Agregar otra cámara'}</Button>
        </>
      )}
      {problem && <Strong role="alert">{problem}</Strong>}
      {extras.map((e, i) => (
        <View key={`${e.name}${i}`}>
          <Strong>{e.name}</Strong>
          <Small>
            {e.likeness === 'different'
              ? 'Las camisetas no coinciden con las del primer video, así que no la uso.'
              : `${e.likeness === 'same' ? 'Las camisetas coinciden.' : 'Las camisetas no bastan para saber si es el mismo partido: confírmalo tú.'} ${e.reading ? 'Lo que se ve ya está sumado a la decisión.' : 'No encontré ahí el cruce entre los dos jugadores.'}`}
          </Small>
        </View>
      ))}
    </Zone>
  )
}

const styles = StyleSheet.create({ video: { gap: 4, marginBottom: 10 } })
