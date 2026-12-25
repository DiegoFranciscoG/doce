import { evaluate, GUIDANCE, type Call } from '@doce/laws'
import type { CallKind } from '@doce/rulings'
import { Link, useLocalSearchParams } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { believe } from '../../src/flow'
import { factsOf, RULINGS } from '../../src/play'
import { Out } from '../../src/ui/button'
import { club } from '../../src/ui/ruling'
import { Table, Zone } from '../../src/ui/table'
import { Ask, Body, Small, Strong, Title } from '../../src/ui/text'
import { VerdictView } from '../../src/ui/verdict'
import { answerText, QUESTIONS, rulingTitle, votes } from '../../src/words'
import { Meta } from '../../src/ui/meta'

const CALL: Record<CallKind, Call> = {
  penaltyGiven: { restart: 'penalty' },
  penaltyNotGiven: { restart: 'playOn' },
  redGiven: { card: 'red' },
  redNotGiven: {},
  secondYellow: { card: 'red' },
  goalGiven: { restart: 'playOn' },
  goalDisallowed: { restart: 'directFreeKick' },
}

export function generateStaticParams() {
  return RULINGS.rulings.map((r) => ({ id: r.id }))
}

export default function Ruling() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const r = RULINGS.rulings.find((x) => x.id === id)
  if (!r)
    return (
      <Table>
        <Title>No tengo ese fallo</Title>
        <Link href="/fallos"><Strong>Ver todos</Strong></Link>
      </Table>
    )
  const facts = factsOf(r)
  const belief = believe(RULINGS.prior, null, facts)
  const shown = (['place', 'action', 'contact', 'impact', 'ballFirst', 'manner', 'origin', 'arm', 'deflection', 'avoidable', 'chance'] as const).filter((f) => facts[f] !== undefined)
  return (
    <Table>
      <Meta title={`${rulingTitle(r)}: ${club(r.home)} contra ${club(r.away)}`} says={r.why} />
      <Zone style={{ maxWidth: 700 }}>
        <Title>{rulingTitle(r)}</Title>
        <Strong>{`${club(r.home)} contra ${club(r.away)}, jornada ${r.round}, minuto ${r.minute.split(':')[0]}`}</Strong>
        <Body>{`${r.why}. ${votes(r)}.`}</Body>
        {r.overturned && <Body>El VAR cambió la decisión.</Body>}
        <Small>
          Resumen nuestro de <Out href={r.source}>{`la tabla de la jornada ${r.round}`}</Out>
        </Small>
      </Zone>
      {shown.length > 0 ? (
        <>
          <Zone>
            <Ask>Los hechos, según el panel</Ask>
            {shown.map((f) => (
              <View key={f} style={styles.fact}>
                <Small style={styles.question}>{QUESTIONS[f].ask}</Small>
                <Strong>{answerText(f, facts[f]!)}</Strong>
              </View>
            ))}
          </Zone>
          <Zone>
            <Small>Y esto es lo que sale al aplicar el reglamento a esos hechos:</Small>
            <VerdictView verdict={evaluate(belief, GUIDANCE.premier)} call={CALL[r.call]} belief={belief} hide={r.id} />
          </Zone>
        </>
      ) : (
        <Body>El documento no da hechos suficientes para aplicar el reglamento, así que aquí solo está el voto.</Body>
      )}
    </Table>
  )
}

const styles = StyleSheet.create({ fact: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, alignItems: 'baseline' }, question: { minWidth: 220 } })
