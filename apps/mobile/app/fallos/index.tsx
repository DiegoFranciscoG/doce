import Head from 'expo-router/head'
import { useMemo, useState } from 'react'
import { FlatList, StyleSheet, Text, View, Pressable } from 'react-native'
import { RULINGS } from '../../src/play'
import { COLOR, FONT } from '../../src/theme'
import { Rod } from '../../src/ui/rod'
import { club, RulingRow } from '../../src/ui/ruling'
import { Table, useWall, Zone } from '../../src/ui/table'
import { Body, Small, Title } from '../../src/ui/text'
import { Out } from '../../src/ui/button'

type Which = 'wrong' | 'split' | 'all'

export default function Rulings() {
  const wall = useWall()
  const [which, setWhich] = useState<Which>('wrong')
  const [team, setTeam] = useState<string | null>(null)
  const teams = useMemo(() => [...new Set(RULINGS.rulings.flatMap((r) => [r.home, r.away]))].sort((a, b) => club(a).localeCompare(club(b), 'es')), [])
  const list = RULINGS.rulings.filter(
    (r) =>
      (which === 'all' || (which === 'wrong' ? r.onField.wrong > r.onField.right : r.onField.wrong > 0 && r.onField.right > 0)) &&
      (!team || r.home === team || r.away === team),
  )
  return (
    <Table>
      <Head><title>Fallos oficiales de la Premier League, jugada por jugada</title></Head>
      <Zone style={{ maxWidth: 700 }}>
        <Title>Lo que dijo el panel</Title>
        <Body>
          Cinco personas revisan cada semana las jugadas clave de la Premier: tres exjugadores o exentrenadores, alguien de la liga y alguien de los árbitros. Estos son sus votos, no los nuestros.
        </Body>
        <Small>{`Jornadas ${RULINGS.rounds.join(', ')} de ${RULINGS.season}. Las que faltan no están publicadas en el mismo formato. Resumen nuestro de los documentos de la liga.`}</Small>
      </Zone>
      <Rod<Which>
        name="Qué fallos ver"
        kit="wine"
        overhang={wall + 16}
        value={which}
        onChange={setWhich}
        stops={[
          { value: 'wrong', label: 'Mal pitadas' },
          { value: 'split', label: 'Con votos divididos' },
          { value: 'all', label: 'Todas' },
        ]}
      />
      <View role="group" aria-label="Equipo" style={styles.teams}>
        {teams.map((t) => (
          <Pressable key={t} role="button" aria-pressed={team === t} onPress={() => setTeam(team === t ? null : t)} style={styles.team}>
            <Text style={[styles.teamText, team === t && styles.on]}>{club(t)}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        scrollEnabled={false}
        data={list}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={<Small style={{ marginBottom: 14 }}>{list.length === 1 ? '1 jugada' : `${list.length} jugadas`}</Small>}
        ListEmptyComponent={<Body>Ninguna de ese equipo. Prueba con «Todas».</Body>}
        ItemSeparatorComponent={() => <View style={{ height: 22 }} />}
        renderItem={({ item }) => <RulingRow ruling={item} />}
        initialNumToRender={40}
      />
      <Small>
        Fuente: <Out href="https://www.premierleague.com/en/news/4725955">panel de jugadas clave de la Premier League</Out>
      </Small>
    </Table>
  )
}

const styles = StyleSheet.create({
  teams: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 2 },
  team: { minHeight: 40, justifyContent: 'center' },
  teamText: { fontFamily: FONT.text, fontSize: 16, color: COLOR.inkSoft },
  on: { fontFamily: FONT.heavy, color: COLOR.ink, textDecorationLine: 'underline' },
})
