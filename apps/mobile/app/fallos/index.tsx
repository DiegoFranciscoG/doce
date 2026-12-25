import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { RULINGS } from '../../src/play'
import { COLOR, FONT } from '../../src/theme'
import { Rod } from '../../src/ui/rod'
import { club, RulingRow } from '../../src/ui/ruling'
import { Pairs, Table, useWall, Zone } from '../../src/ui/table'
import { Body, Small, Title } from '../../src/ui/text'
import { Out } from '../../src/ui/button'
import { Meta } from '../../src/ui/meta'

/** "Jornadas 1 a 15", or the list when there are gaps. */
const rounds = (list: number[]) => (list.length === list.at(-1)! - list[0]! + 1 ? `Jornadas ${list[0]} a ${list.at(-1)}` : `Jornadas ${list.join(', ')}`)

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
      <Meta title="Fallos oficiales de la Premier League, jugada por jugada" says="Cada penal, roja y gol que revisó el panel de la Premier League, con sus votos y el motivo." />
      <Zone style={{ maxWidth: 700 }}>
        <Title>Lo que dijo el panel</Title>
        <Body>
          Cinco personas revisan cada semana las jugadas clave de la Premier: tres exjugadores o exentrenadores, alguien de la liga y alguien de los árbitros. Estos son sus votos, no los nuestros.
        </Body>
        <Small>{`${rounds(RULINGS.rounds)} de ${RULINGS.season}, sin los fueras de juego. Es un resumen nuestro de los documentos de la liga.`}</Small>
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
      <Zone>
        <Small>{list.length === 1 ? '1 jugada' : `${list.length} jugadas`}</Small>
        {list.length === 0 && <Body>Ninguna de ese equipo. Prueba con «Todas».</Body>}
        <Pairs>{list.map((r) => <RulingRow key={r.id} ruling={r} />)}</Pairs>
      </Zone>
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
