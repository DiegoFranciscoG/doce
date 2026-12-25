import type { FactName } from '@doce/laws'
import * as ImagePicker from 'expo-image-picker'
import { Link, useRouter } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native'
import { CameraSearch } from '../src/ui/cameras'
import { believe, hasCall, plan, UNSEEN } from '../src/flow'
import { guidanceOf } from '../src/flow'
import { RULINGS, usePlay } from '../src/play'
import { COLOR, WIDE } from '../src/theme'
import { Button, Out } from '../src/ui/button'
import { Embed } from '../src/ui/embed'
import { FrameView } from '../src/ui/frame'
import { kitFor } from '../src/ui/kits'
import { MatchPicker } from '../src/ui/match'
import { Rod, Rods, type Stop } from '../src/ui/rod'
import { ShareBox } from '../src/ui/share'
import { Table, useWall, Zone } from '../src/ui/table'
import { Ask, Body, Small, Strong, Title } from '../src/ui/text'
import { VerdictView } from '../src/ui/verdict'
import { CARDS, observation, QUESTIONS, RESTARTS, seconds } from '../src/words'
import type { Picture } from '../src/engine/types'
import { useWidth } from '../src/width'
import { Meta } from '../src/ui/meta'

const WORK = {
  loading: 'Preparando los modelos. Solo tarda la primera vez.',
  searching: 'Buscando dónde se cruzan los jugadores.',
  studying: 'Leyendo los cuerpos en ese momento.',
} as const

export default function PlayScreen() {
  const play = usePlay()
  const router = useRouter()
  const wall = useWall()
  const wide = useWidth() >= WIDE
  const { stage, study, facts, call } = play
  const flow = useMemo(() => plan(RULINGS.prior, play.seen, facts, guidanceOf(play.guidance)), [play.seen, facts, play.guidance])
  const belief = believe(RULINGS.prior, play.seen, facts)
  const busy = stage.name === 'loading' || stage.name === 'searching' || stage.name === 'studying'

  // The wooden players wear the colours of the video: one paint for whoever went in, another for the rival.
  const off = study?.reading.offender === 'b' ? study.duel.b : study?.duel.a
  const kit = kitFor(off?.shirt ?? null, 'blue')

  async function another() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'] })
    const file = picked.assets?.[0]
    if (file) void play.startFile(file.uri, file.fileName ?? 'Tu video')
  }

  const viewer = (
    <View style={{ gap: 26 }}>
      {play.link && (
        <Zone>
          <Embed src={play.link.embed} link={play.link.url} title="Video de la jugada" tall={play.link.network === 'tiktok' || play.link.network === 'instagram'} />
          <Small>
            {`Las redes no dejan que otra aplicación lea los cuadros de sus videos, así que este lo miras tú y respondes. Si tienes el archivo, súbelo y marco los cuerpos. `}
            <Out href={play.link.url}>Abrirlo en su página</Out>
          </Small>
          <Button kind="plain" onPress={another}>Subir el archivo</Button>
        </Zone>
      )}

      {busy && (
        <Zone>
          <View style={styles.work}>
            <ActivityIndicator color={COLOR.wall} />
            <Strong aria-live="polite">{WORK[stage.name]}</Strong>
          </View>
          <View role="progressbar" aria-valuenow={Math.round(stage.done * 100)} aria-valuemin={0} aria-valuemax={100} style={styles.lane}>
            <View style={[styles.done, { width: `${stage.done * 100}%` }]} />
          </View>
          <Small>El video no sale de tu aparato. Puedes ir respondiendo mientras tanto.</Small>
        </Zone>
      )}

      {stage.name === 'failed' && (
        <Zone>
          <Strong role="alert">{stage.why}</Strong>
          <Button kind="plain" onPress={another}>Probar con otro video</Button>
        </Zone>
      )}
      {stage.name === 'nothing' && (
        <Zone>
          <Strong>{play.chosen === null ? 'No encontré un cruce entre dos rivales en este video.' : 'En ese momento no veo a dos rivales juntos.'}</Strong>
          <Body>Elige tú el momento con la barra, o responde las preguntas sin el video.</Body>
        </Zone>
      )}

      {play.candidates.length > 0 && (
        <Zone>
          <Ask>¿En cuál es la jugada?</Ask>
          <View style={styles.strip}>
            {play.candidates.map((c) => (
              <Pressable
                key={c.time}
                role="button"
                aria-pressed={play.chosen === c.time}
                aria-label={`Momento ${seconds(c.time)}`}
                disabled={stage.name === 'studying'}
                onPress={() => play.choose(c.time)}
                style={[styles.shot, play.chosen === c.time && styles.shotOn]}
              >
                <FrameView picture={c.picture} label={`Cuadro del video en ${seconds(c.time)}`} />
                <Small style={styles.shotText}>{seconds(c.time)}</Small>
              </Pressable>
            ))}
          </View>
        </Zone>
      )}
      {(play.candidates.length > 0 || stage.name === 'nothing') && play.title && <Scrub onPick={play.choose} busy={busy} />}

      {study && <Closeup />}
    </View>
  )

  const questions = (
    <View style={styles.stack}>
      {flow.questions.map((name, i) => (
        <QuestionRod key={name} name={name} kit={kit} value={facts[name] ?? null} onAnswer={(v) => play.answer(name, v)} skippable={i > 1} overhang={wide ? 0 : wall + 16} />
      ))}

      <Zone>
        <Ask>¿Qué cobró el árbitro?</Ask>
        <Small>Si no lo viste, déjalo en blanco: te digo la decisión, pero no si acertó.</Small>
        <Rod name="Qué cobró" kit="black" stops={RESTARTS} value={call.restart ?? null} onChange={(restart) => play.setCall({ restart })} overhang={wide ? 0 : wall + 16} />
        <Rod name="Qué tarjeta sacó" kit="black" stops={CARDS} value={call.card ?? null} onChange={(card) => play.setCall({ card })} overhang={wide ? 0 : wall + 16} />
      </Zone>

      <MatchPicker />
    </View>
  )

  const outcome = (
    <View style={styles.stack}>
      {flow.done ? (
        <VerdictView verdict={flow.verdict} call={call} belief={belief} beside={wide} />
      ) : (
        <Body>{flow.questions.length === 1 ? 'Responde dónde y qué pasó y sale la decisión.' : 'Sigue respondiendo. Solo pregunto lo que puede cambiar la decisión.'}</Body>
      )}
      {flow.done && !hasCall(call) && <Small>Marca qué cobró el árbitro para saber si acertó.</Small>}
      {flow.done && <CameraSearch />}
      {flow.done && <ShareBox />}
    </View>
  )

  const hasVideo = Boolean(play.link || play.title)
  return (
    <Table>
      <Meta title="Calificar una jugada" says="Contesta unas pocas preguntas sobre la jugada y compara lo que cobró el árbitro con el reglamento." />
      <Zone>
        <Title>{play.title ?? (play.link ? 'La jugada del enlace' : 'Cuéntame la jugada')}</Title>
        {(play.title || play.link || Object.keys(facts).length > 0) && (
          <Button kind="plain" onPress={() => { play.startBlank(); router.replace('/') }}>Empezar otra</Button>
        )}
      </Zone>
      {wide ? (
        // The answers on one side; on the other, the play and what comes out of them.
        <View style={styles.columns}>
          <View style={styles.column}>{questions}</View>
          <View style={[styles.column, styles.stack]}>
            {hasVideo && viewer}
            {outcome}
          </View>
        </View>
      ) : (
        <View style={styles.stack}>
          {hasVideo && viewer}
          {questions}
          {outcome}
        </View>
      )}
      <Small>
        Para esto uso las reglas de {play.guidance === 'premier' ? 'IFAB con las instrucciones de la Premier League' : play.guidance === 'rfef' ? 'IFAB con el manual de la federación española' : 'IFAB, las mismas de FIFA y UEFA'}. <Link href="/reglas" style={styles.link}>Ver las reglas</Link>
      </Small>
    </Table>
  )
}

function QuestionRod({ name, value, onAnswer, skippable, kit, overhang }: { name: FactName; value: string | null; onAnswer: (v: string) => void; skippable: boolean; kit: Parameters<typeof Rod>[0]['kit']; overhang: number }) {
  const q = QUESTIONS[name]
  const stops: Stop<string>[] = skippable && q.stops.length < 4 ? [...q.stops, { value: UNSEEN, label: 'No se ve' }] : q.stops
  return (
    <Zone>
      <Ask>{q.ask}</Ask>
      {q.hint && <Small>{q.hint}</Small>}
      <Rods name={q.ask} stops={stops} value={value} onChange={onAnswer} kit={kit} perRod={4} overhang={overhang} />
      {skippable && q.stops.length >= 4 && <Button kind="plain" onPress={() => onAnswer(UNSEEN)}>{value === UNSEEN ? 'Quedó sin responder' : 'No se ve'}</Button>}
    </Zone>
  )
}

/** Moves through the video to pick a moment by hand. */
function Scrub({ onPick, busy }: { onPick: (time: number) => void; busy: boolean }) {
  const play = usePlay()
  const length = play.length()
  const [width, setWidth] = useState(1)
  const [time, setTime] = useState(length / 2)
  const [picture, setPicture] = useState<Picture | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!open) return
    let live = true
    const wait = setTimeout(() => void play.picture(time)?.then((p) => live && setPicture(p)).catch(() => {}), 120)
    return () => {
      live = false
      clearTimeout(wait)
    }
  }, [time, open, play.picture])
  if (!open) return <Button kind="plain" onPress={() => setOpen(true)}>Es otro momento</Button>
  const move = (x: number) => setTime(Math.min(length, Math.max(0, (x / width) * length)))
  const nudge = (d: number) => setTime((t) => Math.min(length, Math.max(0, t + d)))
  return (
    <Zone>
      {picture && <FrameView picture={picture} label={`Cuadro del video en ${seconds(time)}`} />}
      <View
        role="slider"
        aria-label="Momento del video"
        aria-valuenow={Math.round(time * 100) / 100}
        aria-valuemin={0}
        aria-valuemax={length}
        aria-valuetext={seconds(time)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 0.2 : -0.2)}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={(e) => move(e.nativeEvent.locationX)}
        onResponderMove={(e) => move(e.nativeEvent.locationX)}
        style={styles.scrub}
      >
        <View pointerEvents="none" style={styles.lane}><View style={[styles.done, { width: `${(time / length) * 100}%` }]} /></View>
      </View>
      <View style={styles.actions}>
        <Button kind="plain" onPress={() => nudge(-0.04)}>Un cuadro atrás</Button>
        <Button kind="plain" onPress={() => nudge(0.04)}>Un cuadro adelante</Button>
      </View>
      <Button disabled={busy} onPress={() => onPick(time)}>{`Analizar en ${seconds(time)}`}</Button>
    </Zone>
  )
}

/** The moment frame by frame with the bodies drawn, and what can be said from it. */
function Closeup() {
  const play = usePlay()
  const study = play.study!
  const { steps, closest } = study.evidence
  const start = Math.max(0, steps.findIndex((s) => s.time >= (closest?.time ?? study.duel.time) - 1e-6))
  const [at, setAt] = useState(start)
  const [picture, setPicture] = useState<Picture | null>(null)
  const step = steps[Math.min(at, steps.length - 1)]
  useEffect(() => setAt(start), [start])
  useEffect(() => {
    let live = true
    if (step) void play.picture(step.time)?.then((p) => live && setPicture(p)).catch(() => {})
    return () => {
      live = false
    }
  }, [step, play.picture])
  if (!step) return null
  const touch = closest && Math.abs(closest.time - step.time) < 1e-6 && closest.gap < 0.05 ? closest.at : null
  const read = play.readSize()
  return (
    <Zone>
      <Ask>Lo que se ve</Ask>
      {picture && <FrameView picture={picture} step={step} read={read} touch={touch} label={`Los dos jugadores en ${seconds(step.time)}`} />}
      <View style={styles.actions}>
        <Button kind="plain" disabled={at === 0} onPress={() => setAt((i) => Math.max(0, i - 1))}>Antes</Button>
        <Button kind="plain" disabled={at >= steps.length - 1} onPress={() => setAt((i) => Math.min(steps.length - 1, i + 1))}>Después</Button>
        <Small style={{ alignSelf: 'center' }}>{seconds(step.time)}</Small>
      </View>
      {study.reading.seen.map((o) => (
        <Body key={o.id}>{observation(o)}</Body>
      ))}
      <Small>Esto lo leyó un programa y se equivoca. Tus respuestas mandan sobre lo que él vio.</Small>
    </Zone>
  )
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', gap: 56, alignItems: 'flex-start' },
  column: { flex: 1, minWidth: 0 },
  stack: { gap: 38 },
  work: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  lane: { height: 10, backgroundColor: COLOR.fieldDeep },
  done: { height: 10, backgroundColor: COLOR.wall },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  shot: { flexGrow: 1, flexBasis: 150, maxWidth: 320, borderWidth: 4, borderColor: 'transparent' },
  shotOn: { borderColor: COLOR.ink },
  shotText: { paddingTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  scrub: { height: 48, justifyContent: 'center' },
  link: { color: COLOR.wall, textDecorationLine: 'underline' },
})
