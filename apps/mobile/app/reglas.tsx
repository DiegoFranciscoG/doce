import bundled from '@doce/competitions/data'
import type { Competition } from '@doce/competitions'
import { REFERENCES } from '@doce/laws'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { competitions } from '../src/api'
import { Out } from '../src/ui/button'
import { day } from '../src/ui/match'
import { Pairs, Table, Zone } from '../src/ui/table'
import { Ask, Body, Small, Strong, Title } from '../src/ui/text'
import { Meta } from '../src/ui/meta'

const REGIONS = [['Mundial', 'Selecciones'], ['UEFA', 'Europa'], ['CONMEBOL', 'Sudamérica'], ['CONCACAF', 'Norte y Centroamérica'], ['AFC', 'Asia'], ['CAF', 'África'], ['OFC', 'Oceanía']] as const

export default function Laws() {
  const [list, setList] = useState(bundled as unknown as Competition[])
  useEffect(() => void competitions(bundled as unknown as Competition[]).then(setList), [])
  return (
    <Table>
      <Meta title="Las reglas que usa doce, con su fuente" says="Qué dice el reglamento sobre penales, manos, faltas y expulsiones, con el enlace a cada texto oficial." />
      <Zone style={{ maxWidth: 700 }}>
        <Title>Un solo reglamento para todos</Title>
        <Body>
          FIFA, UEFA y todas las ligas juegan con las Reglas de Juego que escribe IFAB. Lo que cambia de un país a otro son las instrucciones a los árbitros. Aquí solo encontré una diferencia que cambia una decisión: la mano después de un rebote.
        </Body>
      </Zone>
      <Zone>
        <Pairs>
          {Object.values(REFERENCES).map((r) => (
            <View key={r.id} style={styles.rule}>
              <Strong>{r.title}</Strong>
              <Body>{r.says}</Body>
              <Small><Out href={r.url}>{r.source}</Out></Small>
            </View>
          ))}
        </Pairs>
        <Small>Son resúmenes nuestros. El texto que vale es el de cada enlace.</Small>
      </Zone>
      <Zone>
        <Title>{`${list.length} competiciones`}</Title>
        <Body>{`Con ${new Set(list.flatMap((c) => c.teams)).size} equipos. Salen de openfootball, una base de dominio público, y se vuelven a leer cada día.`}</Body>
        {REGIONS.map(([region, name]) => {
          const here = list.filter((c) => c.region === region)
          if (here.length === 0) return null
          return (
            <View key={region} style={styles.region}>
              <Ask>{name}</Ask>
              <Pairs>
                {here.map((c) => (
                  <View key={c.id}>
                    <Body><Strong>{c.name}</Strong>{`, ${c.country}. ${c.teams.length} equipos, temporada ${c.season}`}</Body>
                    <Small><Out href={c.source}>{`Cambió allá el ${day(c.sourceDate)}`}</Out></Small>
                  </View>
                ))}
              </Pairs>
            </View>
          )
        })}
      </Zone>
    </Table>
  )
}

const styles = StyleSheet.create({ rule: { gap: 2 }, region: { gap: 10, marginTop: 14 } })
