import type { FrameSource } from '@doce/vision'
import { act, render, screen as page, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as ImagePicker from 'expo-image-picker'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BLUE, RED, stage, YELLOW, type Scenery } from '../../../packages/vision/test/stage'

const engine = vi.hoisted(() => ({ clips: {} as Record<string, () => unknown>, closed: [] as string[], models: {} }))
vi.mock('../src/engine/runtime', () => ({
  loadModels: async (onStep: (done: number) => void) => {
    onStep(1)
    return engine.models
  },
}))
vi.mock('../src/engine/source', () => ({
  openClip: async (uri: string) => {
    const open = engine.clips[uri]
    if (!open) throw new Error('Ese archivo no es un video que se pueda leer.')
    return { ...(open() as FrameSource), close: () => engine.closed.push(uri), picture: async (time: number) => ({ uri: `${uri}#${time}`, width: 640, height: 360 }) }
  },
}))

import Home from '../app/index'
import PlayScreen from '../app/jugada'
import { PlayProvider, usePlay } from '../src/play'

const ramp = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)))
const trip = (home: typeof RED, away: typeof RED, shift = 0) => (t: number): Scenery => ({
  actors: [
    { x: 80 + shift, y: 150, tall: 90, shirt: home },
    { x: 560 - shift, y: 160, tall: 92, shirt: away },
    { x: 470, y: 130, tall: 88, shirt: home },
    { x: 190 + t * 55, y: 270, tall: 120, shirt: home, lean: 80 * ramp(t, 2, 2.6) },
    { x: 440 - Math.min(t, 2) * 60, y: 275, tall: 120, shirt: away, lean: 62 * ramp(t, 1.5, 1.9), kick: -0.35 * ramp(t, 1.6, 2) },
  ],
  ball: { x: 235 + t * 50, y: 268 },
})

beforeEach(() => {
  engine.closed.length = 0
  engine.clips = {}
  // The stand-ins answer about the last frame that was read, whichever clip it came from.
  const add = (uri: string, play: (t: number) => Scenery, seconds = 4) => {
    const made = stage(seconds, play)
    engine.clips[uri] = () => {
      Object.assign(engine.models, made.models)
      return made.source
    }
  }
  add('penal.mp4', trip(RED, BLUE))
  add('otra-camara.mp4', trip(RED, BLUE, 40))
  add('otro-partido.mp4', trip(YELLOW, [240, 240, 240]))
  add('tribuna.mp4', () => ({ actors: [], elsewhere: true }))
  vi.stubGlobal('fetch', async () => {
    throw new TypeError('no network')
  })
})
afterEach(() => vi.unstubAllGlobals())

let api: ReturnType<typeof usePlay>
function Reach() {
  api = usePlay()
  return null
}
const show = () => render(<PlayProvider><Reach /><PlayScreen /></PlayProvider>)

test('goes from a file to the moment and to what is seen there', async () => {
  show()
  await act(() => api.startFile('penal.mp4', 'Mi video'))
  expect(page.getByRole('heading', { name: 'Mi video' })).toBeTruthy()
  const moments = page.getAllByRole('button', { name: /^Momento/ })
  expect(moments.length).toBeGreaterThan(0)
  await userEvent.click(moments.at(-1)!)
  await waitFor(() => page.getByText('Lo que se ve'), { timeout: 8000 })
  expect(page.getByText(/se juntan|se tocan/)).toBeTruthy()
  expect(page.getByText(/Tus respuestas mandan/)).toBeTruthy()
  // The video never answers for the person: where it was and what happened stay open.
  for (const group of page.getAllByRole('radiogroup')) expect(within(group).queryByRole('radio', { checked: true })).toBeNull()
}, 15_000)

test('joins another camera only when it can be the same match', async () => {
  show()
  await act(() => api.startFile('penal.mp4', 'Mi video'))
  await act(() => api.choose(2))
  const alone = api.seen
  await act(() => api.addCamera('otro-partido.mp4', 'Otro partido'))
  expect(api.extras[0]).toMatchObject({ likeness: 'different', reading: null })
  expect(api.seen).toEqual(alone)
  await act(() => api.addCamera('otra-camara.mp4', 'Otra cámara'))
  expect(api.extras[1]!.likeness).not.toBe('different')
  expect(api.extras[1]!.reading).not.toBeNull()
  expect(engine.closed).toEqual(['otro-partido.mp4', 'otra-camara.mp4'])
}, 15_000)

test('says so when there is nothing to look at, and when the file cannot be read', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  show()
  await act(() => api.startFile('tribuna.mp4', 'La tribuna'))
  expect(api.stage.name).toBe('nothing')
  await act(() => api.startFile('foto.jpg', 'Una foto'))
  expect(page.getByRole('alert').textContent).toMatch(/no es un video/)
  // The questions work without a video.
  expect(page.getAllByRole('radiogroup').length).toBeGreaterThan(0)
})

test('forgets the first video when another one is opened meanwhile', async () => {
  show()
  await act(async () => {
    const first = api.startFile('penal.mp4', 'Primero')
    const second = api.startFile('tribuna.mp4', 'Segundo')
    await Promise.all([first, second])
  })
  expect(api.title).toBe('Segundo')
  expect(api.candidates).toEqual([])
})

test('the home page hands the chosen file over', async () => {
  vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({ canceled: false, assets: [{ uri: 'penal.mp4', width: 640, height: 360, fileName: 'penal.mp4' }] } as never)
  render(<PlayProvider><Reach /><Home /></PlayProvider>)
  await userEvent.click(page.getByRole('button', { name: 'Subir un video' }))
  await waitFor(() => expect(api.stage.name).toBe('choosing'), { timeout: 8000 })
}, 15_000)
