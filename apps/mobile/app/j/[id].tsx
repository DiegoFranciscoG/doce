import type { GuidanceId } from '@doce/laws'
import { Link, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { readShare, reportShare, type Shared } from '../../src/api'
import { believe, guidanceOf, plan } from '../../src/flow'
import { RULINGS } from '../../src/play'
import { Button, Out } from '../../src/ui/button'
import { day } from '../../src/ui/match'
import { Table, Zone } from '../../src/ui/table'
import { Ask, Body, Small, Strong, Title } from '../../src/ui/text'
import { VerdictView } from '../../src/ui/verdict'
import { answerText, callText, QUESTIONS } from '../../src/words'
import type { FactName } from '@doce/laws'
import { Meta } from '../../src/ui/meta'

export function generateStaticParams() {
  return [{ id: '_' }]
}

export default function SharedPlay() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [play, setPlay] = useState<Shared | null | undefined>(undefined)
  useEffect(() => {
    if (id && id !== '_') void readShare(id).then(setPlay, () => setPlay(null))
  }, [id])
  const [report, setReport] = useState<'idle' | 'done' | 'failed'>('idle')
  const verdict = useMemo(() => (play ? plan(RULINGS.prior, null, play.facts, guidanceOf(play.guidance as GuidanceId)).verdict : null), [play])
  return (
    <Table>
      <Meta title="Una jugada compartida" says="Mira qué contestó alguien sobre esta jugada y qué manda el reglamento." />
      {play === undefined && <Body>Abriendo la jugada.</Body>}
      {play === null && (
        <Zone>
          <Title>Esa jugada ya no está</Title>
          <Body>Los enlaces se borran a los 90 días, o antes si quien lo creó lo borró.</Body>
        </Zone>
      )}
      {play && verdict && (
        <>
          <Zone>
            <Title>{play.home ? `${play.home} contra ${play.away}` : 'Una jugada para juzgar'}</Title>
            {play.date && <Small>{day(play.date)}</Small>}
            {report !== 'done' && play.links.map((l) => <Out key={l} href={l}>Ver el video</Out>)}
            {report !== 'done' && play.links.length > 0 && (
              <Button kind="plain" onPress={() => void reportShare(play.id).then(() => setReport('done'), () => setReport('failed'))}>Reportar este video</Button>
            )}
            {report === 'done' && <Strong role="alert">Listo: el video ya no aparece en este enlace.</Strong>}
            {report === 'failed' && <Strong role="alert">No se pudo reportar. Intenta otra vez.</Strong>}
          </Zone>
          <Zone>
            <Ask>Lo que respondió quien la compartió</Ask>
            {(Object.entries(play.facts) as [FactName, string][]).map(([f, v]) => (
              <Body key={f}>{`${QUESTIONS[f].ask} `}<Strong>{answerText(f, v)}</Strong></Body>
            ))}
            <Body>¿Qué cobró el árbitro? <Strong>{callText(play.call)}</Strong></Body>
          </Zone>
          <VerdictView verdict={verdict} call={play.call} belief={believe(RULINGS.prior, null, play.facts)} />
        </>
      )}
      <Link href="/"><Strong>Calificar otra jugada</Strong></Link>
    </Table>
  )
}
