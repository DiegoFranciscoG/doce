import { render, screen as page, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import Home from '../app/index'
import PlayScreen from '../app/jugada'
import Ruling from '../app/fallos/[id]'
import Rulings from '../app/fallos/index'
import SharedPlay from '../app/j/[id]'
import { PlayProvider, RULINGS } from '../src/play'
import { route } from './setup'

afterEach(() => vi.unstubAllGlobals())
const offline = () => vi.stubGlobal('fetch', async () => { throw new TypeError('no network') })
const show = (node: React.ReactNode) => render(<PlayProvider>{node}</PlayProvider>)
const pick = async (question: string | RegExp, option: string) => userEvent.click(within(page.getAllByRole('radiogroup', { name: question }).find((g) => within(g).queryByRole('radio', { name: option }))!).getByRole('radio', { name: option }))

describe('home', () => {
  test('opens a link of a network it knows', async () => {
    show(<Home />)
    await userEvent.type(page.getByLabelText('Enlace del video'), 'https://youtu.be/dQw4w9WgXcQ{Enter}')
    expect(route.pushed).toEqual(['/jugada'])
  })
  test('says what is wrong with a link it cannot use', async () => {
    show(<Home />)
    await userEvent.type(page.getByLabelText('Enlace del video'), 'https://vm.tiktok.com/ZMabc/{Enter}')
    expect(page.getByRole('alert').textContent).toMatch(/dirección completa/)
    expect(route.pushed).toEqual([])
  })
})

describe('rating a play by hand', () => {
  test('asks until the decision is clear and compares it with the call', async () => {
    offline()
    show(<PlayScreen />)
    expect(page.getByText(/Responde dónde y qué pasó/)).toBeTruthy()
    await pick('¿Dónde fue?', 'Dentro del área')
    await pick('¿Qué pasó?', 'Entrada o choque')
    // Whatever it asks next, a person who saw a clear trip would answer this.
    const clear: Record<string, string> = { '¿Lo tocó?': 'Sí, claro', '¿Quién buscó el contacto?': 'El que entró', '¿Cómo entró?': 'Con descuido', '¿Quién llegó antes a la pelota?': 'El que recibió', '¿Eso le cortó la jugada?': 'Lo frenó o lo tumbó', '¿Qué le quitó al rival?': 'Nada claro', '¿Quién lo hizo?': 'El que defendía', '¿Ya tenía amarilla?': 'No', '¿Iba a la pelota?': 'Sí, la disputaba' }
    for (let i = 0; i < 5; i++) {
      const open = page.getAllByRole('radiogroup').find((g) => clear[g.getAttribute('aria-label')!] && !within(g).queryByRole('radio', { checked: true }))
      if (!open) break
      await pick(open.getAttribute('aria-label')!, clear[open.getAttribute('aria-label')!]!)
    }
    expect(page.getByRole('heading', { name: 'Penal' })).toBeTruthy()
    // What would change it never leads to the same place.
    const changes = page.queryAllByText(/^Si es «/).map((line) => line.textContent)
    expect(changes.length).toBeGreaterThan(0)
    expect(changes.filter((line) => /: penal$/.test(line!))).toEqual([])
    await pick('Qué cobró', 'Dejó seguir')
    expect(page.getByRole('heading', { name: 'Mal pitada' })).toBeTruthy()
    expect(page.getByRole('img', { name: /Nivel (?:9|10) de 10/ })).toBeTruthy()
    await pick('Qué cobró', 'Penal')
    expect(page.getByRole('heading', { name: 'Bien pitada' })).toBeTruthy()
  })
})

describe('official rulings', () => {
  test('starts with the calls the panel considered wrong and filters by team', async () => {
    show(<Rulings />)
    expect(page.getByText('42 jugadas')).toBeTruthy()
    await pick('Qué fallos ver', 'Todas')
    expect(page.getByText('328 jugadas')).toBeTruthy()
    await userEvent.click(page.getByRole('button', { name: 'Arsenal' }))
    const count = RULINGS.rulings.filter((r) => r.home === 'ARS' || r.away === 'ARS').length
    expect(page.getByText(`${count} jugadas`)).toBeTruthy()
  })
  test('every one of them opens', () => {
    for (const r of RULINGS.rulings) {
      route.params = { id: r.id }
      const { unmount } = show(<Ruling />)
      expect(page.getAllByRole('heading', { level: 2 }).length).toBeGreaterThan(0)
      unmount()
    }
  }, 30_000)
})

describe('shared play', () => {
  test('shows the answers and the decision', async () => {
    route.params = { id: 'abcd2345' }
    vi.stubGlobal('fetch', async () => Response.json({ id: 'abcd2345', facts: { action: 'handball', place: 'area', arm: 'unnatural' }, call: { restart: 'playOn' }, guidance: 'rfef', competition: 'es.1', home: 'Real Betis Balompié', away: 'Sevilla FC', date: '2026-10-04', minute: null, links: [], createdAt: '', expiresAt: '' }))
    show(<SharedPlay />)
    expect(await page.findByRole('heading', { name: 'Real Betis Balompié contra Sevilla FC' })).toBeTruthy()
    expect(page.getByRole('heading', { name: 'Penal' })).toBeTruthy()
  })
  test('lets whoever opens it report the video', async () => {
    route.params = { id: 'abcd2345' }
    const asked: string[] = []
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      asked.push(`${init?.method ?? 'GET'} ${url}`)
      return init?.method === 'POST' ? new Response(null, { status: 204 }) : Response.json({ id: 'abcd2345', facts: { place: 'area' }, call: {}, guidance: 'ifab', competition: null, home: null, away: null, date: null, minute: null, links: ['https://www.youtube.com/watch?v=abc'], createdAt: '', expiresAt: '' })
    })
    show(<SharedPlay />)
    await userEvent.click(await page.findByRole('button', { name: 'Reportar este video' }))
    expect((await page.findByRole('alert')).textContent).toMatch(/ya no aparece/)
    expect(page.queryByRole('link', { name: 'Ver el video' })).toBeNull()
    expect(asked.at(-1)).toBe('POST /v1/shares/abcd2345/report')
  })
  test('says it plainly when it expired', async () => {
    route.params = { id: 'abcd2345' }
    offline()
    show(<SharedPlay />)
    expect(await page.findByText('Esa jugada ya no está')).toBeTruthy()
  })
})
