import { type Call, type FactName, type GuidanceId } from '@doce/laws'
import type { Link } from '@doce/angles'
import type { Belief } from '@doce/laws'
import { toBelief, type OfficialRuling, type RulingsFile } from '@doce/rulings'
import bundled from '@doce/rulings/data'
import { findMoments, join, sameMatch, studyMoment, type Kit, type Likeness, type Reading, type Study } from '@doce/vision'
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { guidanceFor, plan, type Facts } from './flow'
import { loadModels } from './engine/runtime'
import { openClip } from './engine/source'
import type { Clip, Picture } from './engine/types'

export const RULINGS = bundled as unknown as RulingsFile

export type Stage =
  | { name: 'idle' }
  | { name: 'loading' | 'searching' | 'studying'; done: number }
  | { name: 'choosing' }
  | { name: 'ready' }
  | { name: 'nothing' }
  | { name: 'failed'; why: string }

export interface Candidate {
  time: number
  picture: Picture
}

export interface Match {
  competition: string | null
  country: string | null
  home: string
  away: string
  date: string | null
  minute: number | null
}

const NO_MATCH: Match = { competition: null, country: null, home: '', away: '', date: null, minute: null }

/** Another file of the same play, read with the same models. */
export interface Extra {
  name: string
  likeness: Likeness
  reading: Reading | null
}

interface Play {
  title: string | null
  link: Link | null
  stage: Stage
  candidates: Candidate[]
  chosen: number | null
  study: Study | null
  facts: Facts
  call: Call
  match: Match
  extras: Extra[]
}

const EMPTY: Play = { title: null, link: null, stage: { name: 'idle' }, candidates: [], chosen: null, study: null, facts: {}, call: {}, match: NO_MATCH, extras: [] }

function usePlayState() {
  const [play, setPlay] = useState<Play>(EMPTY)
  const clip = useRef<Clip | null>(null)
  const kits = useRef<Kit[]>([])
  /** Grows with every new video. Work that belongs to an old one is thrown away when it ends. */
  const turn = useRef(0)
  const patch = useCallback((p: Partial<Play>) => setPlay((now) => ({ ...now, ...p })), [])

  const reset = useCallback(() => {
    turn.current++
    clip.current?.close()
    clip.current = null
    kits.current = []
  }, [])

  const startBlank = useCallback(() => {
    reset()
    setPlay(EMPTY)
  }, [reset])

  const startLink = useCallback(
    (link: Link) => {
      reset()
      setPlay({ ...EMPTY, link })
    },
    [reset],
  )

  const startFile = useCallback(
    async (uri: string, title: string) => {
      reset()
      const mine = turn.current
      const live = () => mine === turn.current
      const step = (name: 'loading' | 'searching') => (done: number) => live() && patch({ stage: { name, done } })
      setPlay({ ...EMPTY, title, stage: { name: 'loading', done: 0 } })
      try {
        const [models, source] = await Promise.all([loadModels(step('loading')), openClip(uri)])
        if (!live()) return source.close()
        clip.current = source
        const found = await findMoments(models, source, step('searching'))
        if (!live()) return
        kits.current = found.kits
        const candidates: Candidate[] = []
        for (const m of found.moments.sort((a, b) => a.time - b.time)) candidates.push({ time: m.time, picture: await source.picture(m.time) })
        if (live()) patch({ candidates, stage: { name: candidates.length ? 'choosing' : 'nothing' } })
      } catch (e) {
        if (live()) patch({ stage: { name: 'failed', why: reason(e) } })
      }
    },
    [patch, reset],
  )

  /** Looks closely at one moment. The time may come from a candidate or from the person moving through the video. */
  const choose = useCallback(
    async (time: number) => {
      const source = clip.current
      if (!source) return
      const mine = turn.current
      const live = () => mine === turn.current
      patch({ chosen: time, study: null, stage: { name: 'studying', done: 0 } })
      try {
        const models = await loadModels(() => {})
        const study = await studyMoment(models, source, time, RULINGS.prior, (done) => live() && patch({ stage: { name: 'studying', done } }))
        if (live()) patch({ study, stage: { name: study ? 'ready' : 'nothing' } })
      } catch (e) {
        if (live()) patch({ stage: { name: 'failed', why: reason(e) } })
      }
    },
    [patch],
  )

  /** Reads another camera of the same play and joins what it shows. */
  const addCamera = useCallback(async (uri: string, name: string): Promise<void> => {
    const mine = turn.current
    const models = await loadModels(() => {})
    const source = await openClip(uri)
    try {
      const found = await findMoments(models, source)
      const likeness = sameMatch(kits.current, found.kits)
      const best = found.moments[0]
      const study = best && likeness !== 'different' ? await studyMoment(models, source, best.time, RULINGS.prior) : null
      if (mine === turn.current) setPlay((p) => ({ ...p, extras: [...p.extras, { name, likeness, reading: study?.reading ?? null }] }))
    } finally {
      source.close()
    }
  }, [])

  const picture = useCallback((time: number) => clip.current?.picture(time) ?? null, [])
  const answer = useCallback((fact: FactName, value: string) => setPlay((p) => ({ ...p, facts: { ...p.facts, [fact]: value } })), [])
  const setCall = useCallback((c: Call) => setPlay((p) => ({ ...p, call: { ...p.call, ...c } })), [])
  const setMatch = useCallback((m: Partial<Match>) => setPlay((p) => ({ ...p, match: { ...p.match, ...m } })), [])

  const seen: Belief | null = useMemo(() => {
    const all = [play.study?.reading, ...play.extras.map((e) => e.reading)].filter((r) => r != null)
    return all.length ? join(all).belief : null
  }, [play.study, play.extras])
  const guidance: GuidanceId = guidanceFor(play.match.competition)

  return { ...play, seen, guidance, startBlank, startLink, startFile, choose, addCamera, picture, answer, setCall, setMatch, length: () => clip.current?.duration ?? 0, readSize: () => ({ width: clip.current?.width ?? 1, height: clip.current?.height ?? 1 }) }
}

/** Messages of our own errors are written for people. Any other gets a plain one. */
function reason(e: unknown): string {
  console.error(e)
  return e instanceof Error && e.name === 'Error' && /^(?:Este|Ese|El) /.test(e.message) ? e.message : 'No se pudo analizar el video. Puedes responder las preguntas igual.'
}

type PlayApi = ReturnType<typeof usePlayState>
const Context = createContext<PlayApi | null>(null)

export function PlayProvider({ children }: { children: ReactNode }) {
  return <Context value={usePlayState()}>{children}</Context>
}

export function usePlay(): PlayApi {
  const api = use(Context)
  if (!api) throw new Error('usePlay needs a PlayProvider above it')
  return api
}

/** The facts of an official ruling, as if a person had answered them. */
export function factsOf(r: OfficialRuling): Facts {
  const b = toBelief(r)
  if (!b) return {}
  return Object.fromEntries(
    Object.entries(b).flatMap(([k, v]) => {
      const sure = Object.entries(v as Record<string, number>).find(([, p]) => p === 1)
      return sure ? [[k, sure[0]]] : []
    }),
  )
}

export { plan }
