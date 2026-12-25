import bundled from '@doce/competitions/data'
import type { Competition, Match as Fixture } from '@doce/competitions'
import { useEffect, useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { competitions, fixtures } from '../api'
import { usePlay } from '../play'
import { COLOR, FONT } from '../theme'
import { Button } from './button'
import { Zone } from './table'
import { Ask, Small, Strong } from './text'

const BUNDLED = bundled as unknown as Competition[]
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const day = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number]
  return `${d} de ${MONTHS[m - 1]} de ${y}`
}
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Which match it was. It sets the country's instructions to referees and what to look for in other cameras. */
export function MatchPicker() {
  const { match, setMatch } = usePlay()
  const [open, setOpen] = useState(false)
  const [list, setList] = useState(BUNDLED)
  const [games, setGames] = useState<Fixture[]>([])
  const [text, setText] = useState('')
  const league = list.find((c) => c.id === match.competition) ?? null

  useEffect(() => {
    if (open) void competitions(BUNDLED).then(setList)
  }, [open])
  useEffect(() => {
    setGames([])
    if (!match.competition) return
    let live = true
    void fixtures(match.competition).then((f) => live && setGames(f?.fixtures ?? []))
    return () => {
      live = false
    }
  }, [match.competition])

  const found = useMemo(() => {
    const words = fold(text).split(/\s+/).filter(Boolean)
    const today = new Date().toISOString().slice(0, 10)
    return games
      .filter((g) => g.date <= today && words.every((w) => fold(`${g.home} ${g.away}`).includes(w)))
      .reverse()
      .slice(0, 8)
  }, [games, text])

  if (!open)
    return (
      <Zone>
        <Ask>¿De qué partido es?</Ask>
        {match.home ? <Strong>{`${match.home} contra ${match.away}${match.date ? `, ${day(match.date)}` : ''}`}</Strong> : <Small>Con el partido uso las instrucciones de esa liga y busco otras cámaras. Puedes saltarlo.</Small>}
        <Button kind="plain" onPress={() => setOpen(true)}>{match.home ? 'Cambiar partido' : 'Elegir partido'}</Button>
      </Zone>
    )

  return (
    <Zone>
      <Ask>{league ? `${league.name}, ${league.country}` : '¿Qué competición?'}</Ask>
      {!league ? (
        <View style={styles.leagues}>
          {list.map((c) => (
            <Pressable key={c.id} role="button" onPress={() => setMatch({ competition: c.id, country: c.country })} style={styles.league}>
              <Text style={styles.name}>{c.name}</Text>
              <Small>{`${c.country} ${c.season}`}</Small>
            </Pressable>
          ))}
        </View>
      ) : (
        <>
          <TextInput value={text} onChangeText={setText} placeholder="Escribe un equipo" placeholderTextColor={COLOR.inkSoft} aria-label="Buscar partido por equipo" autoCorrect={false} style={styles.input} />
          {found.map((g) => (
            <Pressable key={`${g.date}${g.home}`} role="button" onPress={() => { setMatch({ home: g.home, away: g.away, date: g.date }); setOpen(false) }} style={styles.game}>
              <Strong>{`${g.home} contra ${g.away}`}</Strong>
              <Small>{day(g.date)}</Small>
            </Pressable>
          ))}
          {games.length > 0 && found.length === 0 && <Small>Ningún partido jugado con ese nombre.</Small>}
          <Small>{`Datos de openfootball, de dominio público, revisados el ${day(league.sourceDate)}.`}</Small>
          <Button kind="plain" onPress={() => { setMatch({ competition: null, country: null, home: '', away: '', date: null }); setText('') }}>Otra competición</Button>
        </>
      )}
      <Button kind="plain" onPress={() => setOpen(false)}>Dejarlo así</Button>
    </Zone>
  )
}

const styles = StyleSheet.create({
  leagues: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 6 },
  league: { minHeight: 48, flexBasis: 150, flexGrow: 1, justifyContent: 'center' },
  name: { fontFamily: FONT.heavy, fontSize: 17, lineHeight: 22, color: COLOR.wall },
  input: { minHeight: 48, borderBottomWidth: 2, borderColor: COLOR.ink, fontFamily: FONT.text, fontSize: 17, color: COLOR.ink },
  game: { minHeight: 48, justifyContent: 'center' },
})
