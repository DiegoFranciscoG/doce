import { PREMIER_CLUBS, type OfficialRuling } from '@doce/rulings'
import { shortName } from '@doce/angles'
import { Link } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { COLOR, FONT } from '../theme'
import { rulingTitle, votes } from '../words'
import { Body, Small } from './text'

export const club = (code: string) => shortName(PREMIER_CLUBS[code] ?? code)

export function RulingRow({ ruling: r }: { ruling: OfficialRuling }) {
  return (
    <View style={{ gap: 2 }}>
      <Link href={{ pathname: '/fallos/[id]', params: { id: r.id } }} style={styles.title}>{rulingTitle(r)}</Link>
      <Body>{r.why}</Body>
      <Small>{`${club(r.home)} contra ${club(r.away)}, jornada ${r.round}, minuto ${r.minute.split(':')[0]}. ${votes(r)}.`}</Small>
    </View>
  )
}

const styles = StyleSheet.create({ title: { fontFamily: FONT.heavy, fontSize: 19, lineHeight: 26, color: COLOR.wall, textDecorationLine: 'underline' } })
