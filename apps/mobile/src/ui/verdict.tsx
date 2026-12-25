import { REFERENCES, review, type Belief, type Call, type Verdict } from '@doce/laws'
import { similar } from '@doce/rulings'
import { Link } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'
import { hasCall } from '../flow'
import { RULINGS } from '../play'
import { COLOR, FONT } from '../theme'
import { answerText, decision, reviewText, reviewTitle, rulingTitle, share, votes } from '../words'
import { Beads } from './beads'
import { club } from './ruling'
import { Out } from './button'
import { useWall, Zone } from './table'
import { Ask, Body, Small, Strong, Title } from './text'

const BAND = { green: COLOR.green, orange: COLOR.orange, red: COLOR.red } as const

/** The decision, the call compared with it, the rules behind it and what would change it. */
export function VerdictView({ verdict, call, belief, hide, beside }: { verdict: Verdict; call: Call; belief: Belief; hide?: string; beside?: boolean }) {
  const wall = useWall()
  const best = verdict.best
  const others = verdict.options.slice(1).filter((o) => o.probability >= 0.05).slice(0, 3)
  const checked = hasCall(call) ? review(verdict, call) : null
  const near = similar(RULINGS.rulings.filter((r) => r.id !== hide), belief, 3).filter((s) => s.likeness > 0.6)
  // Only the answers that lead somewhere else: the others change nothing.
  const swings = verdict.swings
    .filter((s) => s.weight > 0.1)
    .map((s) => ({ ...s, outcomes: s.outcomes.filter((o) => decision(o.best) !== decision(best)) }))
    .filter((s) => s.outcomes.length > 0)
    .slice(0, 2)

  return (
    <View style={{ gap: 36 }}>
      <View aria-live="polite" style={{ gap: 10 }}>
        <Text role="heading" aria-level={2} style={styles.decision}>{decision(best)}</Text>
        <Body>
          {best.probability >= 0.95
            ? 'Con esos hechos el reglamento no deja dudas.'
            : best.probability >= 0.7
              ? `Es lo más probable: ${share(best.probability)}. Queda algo sin resolver.`
              : `Está dividida: ${share(best.probability)} a favor de esta decisión.`}
        </Body>
        {others.length > 0 && best.probability < 0.95 && (
          <View style={{ gap: 5, marginTop: 4 }}>
            {[best, ...others].map((o) => (
              <View key={decision(o)} style={styles.option}>
                <View style={styles.lane}>
                  <View style={[styles.length, { width: `${Math.max(2, o.probability * 100)}%` }]} />
                </View>
                <Small style={styles.optionText}>{`${share(o.probability)}  ${decision(o)}`}</Small>
              </View>
            ))}
          </View>
        )}
      </View>

      {checked && (
        <Zone>
          <Ask>{reviewTitle(checked)}</Ask>
          <Beads level={checked.level} band={checked.band} overhang={beside ? 0 : wall + 16} />
          <Strong style={{ color: BAND[checked.band] }}>{`Nivel ${checked.level} de 10`}</Strong>
          <Body>{reviewText(checked)}</Body>
          <Small>
            Es la escala que usan los árbitros españoles para el VAR: hasta 3 está bien, de 4 a 8 es interpretable, 9 y 10 son error claro. <Out href={REFERENCES.var.url}>Ver el manual</Out>
          </Small>
        </Zone>
      )}

      <Zone>
        <Ask>La regla</Ask>
        {best.references.map((id) => {
          const r = REFERENCES[id]
          return (
            <View key={id} style={styles.rule}>
              <Strong>{r.title}</Strong>
              <Body>{r.says}</Body>
              <Small>
                Resumen nuestro. El texto que vale: <Out href={r.url}>{r.source}</Out>
              </Small>
            </View>
          )
        })}
      </Zone>

      {swings.length > 0 && (
        <Zone>
          <Ask>Lo que la cambiaría</Ask>
          {swings.map((s) => (
            <View key={s.fact} style={{ gap: 2 }}>
              {s.outcomes.map((o) => (
                <Body key={o.value}>
                  {`Si es «${answerText(s.fact, o.value).toLowerCase()}»: `}
                  <Strong>{decision(o.best).toLowerCase()}</Strong>
                </Body>
              ))}
            </View>
          ))}
        </Zone>
      )}

      {near.length > 0 && (
        <Zone>
          <Ask>Parecidas que ya juzgó un panel oficial</Ask>
          {near.map(({ ruling: r }) => (
            <View key={r.id} style={{ gap: 2 }}>
              <Link href={{ pathname: '/fallos/[id]', params: { id: r.id } }} style={styles.near}>
                {`${rulingTitle(r)}: ${club(r.home)} contra ${club(r.away)}`}
              </Link>
              <Small>{`${r.why}. ${votes(r)}.`}</Small>
            </View>
          ))}
        </Zone>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  decision: { fontFamily: FONT.sign, fontSize: 44, lineHeight: 49, color: COLOR.ink },
  option: { gap: 1 },
  lane: { height: 9, backgroundColor: COLOR.fieldDeep },
  length: { height: 9, backgroundColor: COLOR.wall },
  optionText: { color: COLOR.ink },
  rule: { gap: 3, marginBottom: 8, maxWidth: 640 },
  near: { fontFamily: FONT.strong, fontSize: 17, lineHeight: 25, color: COLOR.wall, textDecorationLine: 'underline' },
})
