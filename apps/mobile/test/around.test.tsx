import { act, render, screen as page, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as Clipboard from 'expo-clipboard'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import How from '../app/como-funciona'
import PlayScreen from '../app/jugada'
import Lost from '../app/+not-found'
import Privacy from '../app/privacidad'
import Laws from '../app/reglas'
import Terms from '../app/condiciones'
import { PlayProvider, usePlay } from '../src/play'

const league = JSON.parse(readFileSync(join(import.meta.dirname, '../../../packages/competitions/data/fixtures/es.1.json'), 'utf8'))
let asked: { url: string; body: unknown }[] = []
/** Answers like the service does. What is not in the list fails, like a phone without signal. */
const serve = (answers: Record<string, unknown>) =>
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    asked.push({ url, body: init?.body ? JSON.parse(init.body as string) : null })
    const hit = Object.entries(answers).find(([part]) => url.includes(part))
    if (!hit) throw new TypeError('no network')
    return Response.json(hit[1])
  })

let api: ReturnType<typeof usePlay>
function Reach() {
  api = usePlay()
  return null
}
const show = (node: React.ReactNode) => render(<PlayProvider><Reach />{node}</PlayProvider>)
const press = (name: string | RegExp) => userEvent.click(page.getByRole('button', { name }))
async function answer() {
  await act(async () => {
    for (const [k, v] of Object.entries({ place: 'area', action: 'challenge', contact: 'clear', manner: 'careless', origin: 'offender', impact: 'yes', ballFirst: 'no', chance: 'none', side: 'defending', booked: 'no', playingBall: 'yes' })) api.answer(k as never, v)
    api.setCall({ restart: 'playOn' })
  })
}

beforeEach(() => {
  asked = []
})
afterEach(() => vi.unstubAllGlobals())

test('choosing the match brings the instructions of that league and the search in other cameras', async () => {
  serve({
    'fixtures/es.1.json': league,
    '/v1/angles': {
      words: ['Real Betis Sevilla penal'],
      youtube: 'ok',
      networks: [],
      videos: [{ id: 'abc', title: 'Betis 1 Sevilla 1, el penal', channel: 'Una peña', published: '2026-09-21', url: 'https://www.youtube.com/watch?v=abc', embed: 'https://www.youtube-nocookie.com/embed/abc', fit: 0.9 }],
    },
  })
  show(<PlayScreen />)
  await answer()
  await press('Elegir partido')
  await press(/^Primera División\s*España/)
  await userEvent.type(await page.findByLabelText('Buscar partido por equipo'), 'betis')
  const games = await page.findAllByRole('button', { name: /Betis/ })
  expect(games.length).toBeGreaterThan(0)
  await userEvent.click(games[0]!)
  expect(api.guidance).toBe('rfef')
  expect(api.match.date! <= new Date().toISOString().slice(0, 10)).toBe(true)

  await press('Buscar otras cámaras')
  expect(await page.findByText('Betis 1 Sevilla 1, el penal')).toBeTruthy()
  expect(page.getByText(/Nadie ha comprobado que sea la misma jugada/)).toBeTruthy()
  await press('Ver aquí')
  expect(page.getByTitle('Betis 1 Sevilla 1, el penal').getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/abc')
  // The networks that do not let others search get a link to their own page, and the reason.
  for (const name of ['TikTok', 'Instagram', 'Facebook', 'X']) expect(page.getByRole('link', { name: `Buscar en ${name}` }).getAttribute('href')).toMatch(/^https:/)
  expect(page.queryByRole('link', { name: 'Buscar en YouTube' })).toBeNull()
}, 15_000)

test('without the service it still opens every network with the words written', async () => {
  serve({ 'fixtures/es.1.json': league })
  show(<PlayScreen />)
  await answer()
  await act(async () => api.setMatch({ competition: 'es.1', country: 'España', home: league.fixtures[0].home, away: league.fixtures[0].away, date: league.fixtures[0].date }))
  await press('Buscar otras cámaras')
  expect(await page.findByRole('link', { name: 'Buscar en YouTube' })).toBeTruthy()
  expect(page.getAllByRole('link', { name: /^Buscar en/ })).toHaveLength(5)
})

test('a link carries the answers and the match, and nothing about the person', async () => {
  serve({ '/v1/shares': { id: 'abcd2345', deleteKey: 'k', expiresAt: '2027-03-25' } })
  show(<PlayScreen />)
  await answer()
  await press('Crear enlace')
  await press('Copiar enlace')
  expect(await page.findByRole('button', { name: 'Enlace copiado' })).toBeTruthy()
  expect(vi.mocked(Clipboard.setStringAsync).mock.lastCall![0]).toMatch(/\/j\/abcd2345$/)
  await press('Borrar enlace')
  expect((await page.findByRole('alert')).textContent).toMatch(/ya no existe/)
  const { body } = asked.find((a) => a.url.endsWith('/v1/shares'))!
  expect(Object.keys(body as object).sort()).toEqual(['away', 'call', 'competition', 'date', 'facts', 'guidance', 'home', 'links', 'minute'])
})

test('says so when the link could not be created', async () => {
  serve({})
  show(<PlayScreen />)
  await answer()
  await press('Crear enlace')
  expect((await page.findByRole('alert')).textContent).toMatch(/Intenta otra vez/)
})

test('a play shown from a network is rated without downloading it', async () => {
  serve({})
  show(<PlayScreen />)
  await act(async () => api.startLink({ network: 'tiktok', id: '7', url: 'https://www.tiktok.com/@a/video/7', embed: 'https://www.tiktok.com/player/v1/7', start: 0 }))
  expect(page.getByTitle('Video de la jugada').getAttribute('src')).toBe('https://www.tiktok.com/player/v1/7')
  expect(page.queryByRole('button', { name: /^Momento/ })).toBeNull()
  expect(asked).toEqual([])
})

test('the written pages open and link to their sources', async () => {
  serve({})
  for (const [Page, text] of [[How, /312 de/], [Privacy, /Tu video no sale/], [Lost, /no existe/], [Terms, /El video que compartes/], [Laws, /Un solo reglamento/]] as const) {
    const { unmount } = show(<Page />)
    expect(page.getAllByText(text).length).toBeGreaterThan(0)
    for (const link of within(page.getByRole('main')).queryAllByRole('link')) expect(link.getAttribute('href')).toMatch(/^(?:https:\/\/|\/)/)
    unmount()
  }
  await waitFor(() => {})
})
