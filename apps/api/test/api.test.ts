import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { getPlatformProxy, type PlatformProxy } from 'wrangler'
import { app } from '../src/app.ts'
import type { Env } from '../src/env.ts'
import { clean, KEEP_DAYS } from '../src/shares.ts'
import { findVideos } from '../src/youtube.ts'

let proxy: PlatformProxy<Record<string, unknown>>
let env: Env

beforeAll(async () => {
  proxy = await getPlatformProxy({ configPath: join(import.meta.dirname, '../wrangler.jsonc'), persist: false })
  const db = proxy.env['DB'] as D1Database
  const sql = readFileSync(join(import.meta.dirname, '../migrations/0001_start.sql'), 'utf8').replace(/--.*$/gm, '')
  for (const statement of sql.split(';').map((s) => s.trim()).filter(Boolean)) await db.prepare(statement).run()
  env = { DB: db, DATA_URL: 'https://data.invalid' }
})
afterAll(() => proxy.dispose())
afterEach(() => vi.unstubAllGlobals())

/** Without network, so the answers come from the copy that travels with the code. */
const offline = () => vi.stubGlobal('fetch', async () => { throw new TypeError('no network') })
const post = (path: string, body: unknown) => app.request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }, env)

describe('verdicts', () => {
  test('a clear trip inside the area that was not given is a clear error', async () => {
    offline()
    const res = await post('/v1/verdicts', {
      facts: { action: 'challenge', place: 'area', contact: 'clear', impact: 'yes', ballFirst: 'no', manner: 'careless', origin: 'offender', playingBall: 'yes', chance: 'none', side: 'defending' },
      call: { restart: 'playOn', card: 'none' },
    })
    expect(res.status).toBe(200)
    const v = (await res.json()) as any
    expect(v.options[0]).toMatchObject({ restart: 'penalty', card: 'none', against: 'defending' })
    expect(v.review).toMatchObject({ level: 10, band: 'red', reviewable: true })
    expect(v.options[0].references[0].url).toMatch(/^https:\/\/www\.theifab\.com\//)
    expect(v.similar.length).toBeGreaterThan(0)
    expect(v.question).toBeNull()
  })

  test('with little known it says so and asks', async () => {
    offline()
    const v = (await (await post('/v1/verdicts', { facts: { action: 'challenge', place: 'area' } })).json()) as any
    expect(v.options.length).toBeGreaterThan(2)
    expect(v.question.values.length).toBeGreaterThan(1)
    expect(v.review).toBeNull()
  })

  test('a clear deflection matters in England and not in Spain', async () => {
    offline()
    const facts = { action: 'handball', place: 'area', arm: 'unnatural', deflection: 'clear', deliberate: 'no', side: 'defending', chance: 'none' }
    const best = async (guidance: string) => ((await (await post('/v1/verdicts', { facts, guidance })).json()) as any).options[0].restart
    expect(await best('premier')).toBe('playOn')
    expect(await best('rfef')).toBe('penalty')
  })

  test.each([[{ facts: { action: 'penal' } }], [{ facts: { invented: 'yes' } }], [{ facts: {}, guidance: 'fifa' }], [{}]])('rejects %j', async (body) => {
    offline()
    const res = await post('/v1/verdicts', body)
    expect(res.status).toBe(400)
    expect(((await res.json()) as any).error).toBeTruthy()
  })
})

describe('competitions', () => {
  test('lists them from the bundled copy when the daily data cannot be read', async () => {
    offline()
    const list = (await (await app.request('/v1/competitions', {}, env)).json()) as any[]
    expect(list.find((c) => c.id === 'es.1').teams).toHaveLength(20)
  })
  test('prefers the daily data', async () => {
    vi.stubGlobal('fetch', async (u: string) => (u === 'https://data.invalid/competitions.json' ? Response.json([{ id: 'fresh' }]) : new Response(null, { status: 404 })))
    expect(await (await app.request('/v1/competitions', {}, env)).json()).toEqual([{ id: 'fresh' }])
  })
  test('an unknown one is a 404 and never becomes a path', async () => {
    offline()
    expect((await app.request('/v1/competitions/zz.9', {}, env)).status).toBe(404)
    expect((await app.request('/v1/competitions/..%2Fsecret', {}, env)).status).toBe(400)
  })
})

describe('other cameras', () => {
  const play = { home: 'Arsenal FC', away: 'Chelsea FC', what: 'penalty', date: '2026-10-04' } as const
  const answer = { items: [
    { id: { videoId: 'aaaaaaaaaaa' }, snippet: { title: 'Arsenal v Chelsea &#39;penalty&#39;', channelTitle: 'A fan', publishedAt: '2026-10-05T08:00:00Z' } },
    { id: { videoId: 'bbbbbbbbbbb' }, snippet: { title: 'Cooking pasta', channelTitle: 'Kitchen', publishedAt: '2026-10-05T08:00:00Z' } },
    { id: {}, snippet: { title: 'A channel' } },
  ] }

  test('without a key it sends the person to each network', async () => {
    offline()
    const a = (await (await app.request('/v1/angles?home=Arsenal%20FC&away=Chelsea%20FC&country=Inglaterra', {}, env)).json()) as any
    expect(a.youtube).toBe('off')
    expect(a.words[0]).toBe('Arsenal Chelsea penalty')
    expect(a.networks).toHaveLength(5)
    expect(a.networks.every((n: any) => n.searchHere === false && n.search.includes('Arsenal'))).toBe(true)
  })

  test('keeps the ones that fit and asks YouTube once per play and day', async () => {
    const get = vi.fn(async () => Response.json(answer)) as unknown as typeof fetch
    const withKey = { ...env, YOUTUBE_KEY: 'test-only' }
    const now = Date.parse('2026-10-06T12:00:00Z')
    const first = await findVideos(withKey, 'Arsenal Chelsea penalty', play, now, get)
    expect(first.videos.map((v) => [v.id, v.title])).toEqual([['aaaaaaaaaaa', "Arsenal v Chelsea 'penalty'"]])
    await findVideos(withKey, 'Arsenal Chelsea penalty', play, now + 1000, get)
    expect(get).toHaveBeenCalledTimes(1)
    await findVideos(withKey, 'Arsenal Chelsea penalty', play, now + 86_400_001, get)
    expect(get).toHaveBeenCalledTimes(2)
  })

  test('stops before going over the daily quota', async () => {
    const get = vi.fn(async () => Response.json({ items: [] })) as unknown as typeof fetch
    const withKey = { ...env, YOUTUBE_KEY: 'test-only' }
    const now = Date.parse('2026-11-06T12:00:00Z')
    await env.DB.prepare("INSERT INTO quota (day, used) VALUES ('2026-11-06', 94)").run()
    expect((await findVideos(withKey, 'one', play, now, get)).state).toBe('ok')
    expect((await findVideos(withKey, 'two', play, now, get)).state).toBe('spent')
    expect(get).toHaveBeenCalledTimes(1)
  })

  test('a failure of YouTube is told apart from no results', async () => {
    const get = vi.fn(async () => new Response('', { status: 500 })) as unknown as typeof fetch
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await findVideos({ ...env, YOUTUBE_KEY: 'test-only' }, 'three', play, Date.parse('2026-11-09T12:00:00Z'), get)).state).toBe('failed')
  })
})

describe('shares', () => {
  beforeEach(offline)
  const body = {
    facts: { action: 'handball', place: 'area' },
    call: { restart: 'penalty' },
    guidance: 'rfef',
    competition: 'es.1',
    home: 'Real Betis Balompié',
    away: 'Sevilla FC',
    date: '2026-10-04',
    minute: 63,
    links: ['https://www.instagram.com/reel/DBcdEfGhIjK/?igsh=whoshared', 'https://example.com/x'],
  }

  test('saves, reads and deletes', async () => {
    const res = await post('/v1/shares', body)
    expect(res.status).toBe(201)
    const { id, deleteKey } = (await res.json()) as { id: string; deleteKey: string }
    const kept = (await (await app.request(`/v1/shares/${id}`, {}, env)).json()) as any
    expect(kept).toMatchObject({ facts: body.facts, home: body.home, minute: 63, links: ['https://www.instagram.com/reel/DBcdEfGhIjK/'] })
    expect(JSON.stringify(kept)).not.toMatch(/whoshared|delete/i)

    const wrong = await app.request(`/v1/shares/${id}`, { method: 'DELETE', headers: { 'x-delete-key': 'not-the-right-key' } }, env)
    expect(wrong.status).toBe(404)
    const right = await app.request(`/v1/shares/${id}`, { method: 'DELETE', headers: { 'x-delete-key': deleteKey } }, env)
    expect(right.status).toBe(204)
    expect((await app.request(`/v1/shares/${id}`, {}, env)).status).toBe(404)
  })

  test('takes the video off as soon as somebody reports it', async () => {
    const { id } = (await (await post('/v1/shares', body)).json()) as { id: string }
    expect((await post(`/v1/shares/${id}/report`, {})).status).toBe(204)
    const left = (await (await app.request(`/v1/shares/${id}`, {}, env)).json()) as { links: string[]; facts: unknown }
    expect(left.links).toEqual([])
    expect(left.facts).toEqual(body.facts)
    expect((await post('/v1/shares/zzzzzzzz/report', {})).status).toBe(404)
  })

  test('only takes matches between teams of the list', async () => {
    expect((await post('/v1/shares', { ...body, home: 'Cualquier cosa' })).status).toBe(400)
    expect((await post('/v1/shares', { ...body, competition: null })).status).toBe(400)
  })

  test('does not take text of its own', async () => {
    expect((await post('/v1/shares', { ...body, comment: 'hola' })).status).toBe(400)
  })

  test('the daily job deletes what expired', async () => {
    const { id } = (await (await post('/v1/shares', body)).json()) as { id: string }
    await clean(env.DB, Date.now() + (KEEP_DAYS + 1) * 86_400_000)
    expect(await env.DB.prepare('SELECT count(*) AS n FROM shares WHERE id = ?1').bind(id).first('n')).toBe(0)
  })
})

test('the published description matches the code', async () => {
  const live = await (await app.request('/v1/openapi.json', {}, env)).json()
  expect(live).toEqual(JSON.parse(readFileSync(join(import.meta.dirname, '../../../docs/openapi.json'), 'utf8')))
})

test('only the pages written in the settings may call it from a browser', async () => {
  const ask = async (origin: string) => (await app.request('/v1/health', { headers: { origin } }, { ...env, WEB_ORIGINS: 'https://one.example https://two.example' })).headers.get('access-control-allow-origin')
  expect(await ask('https://two.example')).toBe('https://two.example')
  expect(await ask('https://other.example')).toBeNull()
})
