import { createRoute, OpenAPIHono, z } from '@hono/zod-openapi'
import { NETWORKS, searches, searchPage, type NetworkId } from '@doce/angles'
import bundledCompetitions from '@doce/competitions/data' with { type: 'json' }
import type { Competition } from '@doce/competitions'
import type { GuidanceId } from '@doce/laws'
import type { RulingsFile } from '@doce/rulings'
import bundledRulings from '@doce/rulings/data' with { type: 'json' }
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import type { Env } from './env.ts'
import { Angles, AnglesQuery, Call, Facts, Guidance, Problem, Share, ShareInput, Verdict } from './schemas.ts'
import { load, remove, report, save } from './shares.ts'
import { judge } from './verdict.ts'
import { findVideos } from './youtube.ts'

const json = <T extends z.ZodType>(schema: T, description: string) => ({ description, content: { 'application/json': { schema } } })
const problem = (description: string) => json(Problem, description)

/** The daily job leaves fresh data in a branch. If it cannot be read, the copy that came with this version is used. */
async function fresh<T>(env: Env, file: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${env.DATA_URL}/${file}`, { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit)
    if (res.ok) return (await res.json()) as T
  } catch {
    // No network: the bundled copy is still real data, only older.
  }
  return fallback
}

export const app = new OpenAPIHono<{ Bindings: Env }>({
  defaultHook: (result, c) => {
    if (!result.success) return c.json({ error: result.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') }, 400)
  },
})

/** The web lives next to this service. Any other page that may call it is written in WEB_ORIGINS; the phone apps send no origin. */
const allowed = (origin: string, c: { env: Env }) => (c.env.WEB_ORIGINS?.split(' ').includes(origin) ? origin : null)

app.use('/v1/*', cors({ origin: allowed, allowMethods: ['GET', 'POST', 'DELETE'], maxAge: 86_400 }), secureHeaders())
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: 'No se pudo completar. Intenta otra vez en un momento.' }, 500)
})
app.notFound((c) => c.json({ error: 'Esa dirección no existe.' }, 404))

app.openapi(createRoute({ method: 'get', path: '/v1/health', summary: 'Is the service up?', responses: { 200: json(z.object({ ok: z.literal(true) }), 'It is up') } }), (c) => c.json({ ok: true as const }, 200))

app.openapi(
  createRoute({ method: 'get', path: '/v1/competitions', summary: 'Competitions with their teams, source and date', responses: { 200: json(z.array(z.any()), 'List of competitions') } }),
  async (c) => {
    c.header('Cache-Control', 'public, max-age=3600')
    return c.json(await fresh<Competition[]>(c.env, 'competitions.json', bundledCompetitions as Competition[]), 200)
  },
)

app.openapi(
  createRoute({
    method: 'get',
    path: '/v1/competitions/{id}',
    summary: 'One competition with its matches',
    request: { params: z.object({ id: z.string().regex(/^[a-z.0-9]{2,20}$/) }) },
    responses: { 200: json(z.any(), 'Competition and matches'), 404: problem('Unknown competition') },
  }),
  async (c) => {
    const { id } = c.req.valid('param')
    if (!(bundledCompetitions as Competition[]).some((x) => x.id === id)) return c.json({ error: 'No conozco esa competición.' }, 404)
    const file = await fresh<unknown>(c.env, `fixtures/${id}.json`, null)
    if (file) return c.json(file, 200)
    const kept = await c.env.ASSETS?.fetch(new URL(`/data/fixtures/${id}.json`, c.req.url).toString())
    return kept?.ok ? c.json(await kept.json(), 200) : c.json({ error: 'Los partidos no están disponibles ahora.' }, 404)
  },
)

app.openapi(
  createRoute({
    method: 'post',
    path: '/v1/verdicts',
    summary: 'Apply the Laws to a set of facts',
    description: 'Facts that are not given are filled with how often they happen in official rulings, and the answer says which one to ask next.',
    request: { body: { required: true, ...json(z.strictObject({ facts: Facts, call: Call.optional(), guidance: Guidance }), 'Facts, what the referee gave and whose instructions to follow') } },
    responses: { 200: json(Verdict, 'Possible decisions with their probability'), 400: problem('A fact is not in its closed list') },
  }),
  async (c) => {
    const { facts, call, guidance } = c.req.valid('json')
    return c.json(judge(facts, call ?? null, guidance as GuidanceId, await fresh<RulingsFile>(c.env, 'rulings.json', bundledRulings as unknown as RulingsFile)), 200)
  },
)

app.openapi(
  createRoute({
    method: 'get',
    path: '/v1/angles',
    summary: 'Other videos that may show the same play',
    description: 'Searches YouTube and gives the search page of the networks that do not let other programs search. A result is only a candidate: its title and date fit, nobody has checked that it is the same play.',
    request: { query: AnglesQuery },
    responses: { 200: json(Angles, 'Candidates'), 400: problem('A team is missing'), 429: problem('Too many searches in a minute') },
  }),
  async (c) => {
    const who = c.req.header('cf-connecting-ip') ?? 'local'
    if (c.env.LIMITER && !(await c.env.LIMITER.limit({ key: `angles:${who}` })).success) return c.json({ error: 'Demasiadas búsquedas seguidas. Espera un minuto.' }, 429)
    const play = c.req.valid('query')
    const words = searches(play)
    const { state, videos } = await findVideos(c.env, words[0]!, play)
    return c.json(
      { words, youtube: state, videos, networks: (Object.keys(NETWORKS) as NetworkId[]).map((id) => ({ ...NETWORKS[id], searchHere: id === 'youtube' && state === 'ok', search: searchPage(id, words[0]!) })) },
      200,
    )
  },
)

app.openapi(
  createRoute({
    method: 'post',
    path: '/v1/shares',
    summary: 'Save a verdict to share it',
    description: 'Keeps the facts, the match and up to six public links for 90 days. It takes no video, no free text and nothing about who shares it.',
    request: { body: { required: true, ...json(ShareInput, 'The verdict') } },
    responses: { 201: json(z.object({ id: z.string(), deleteKey: z.string(), expiresAt: z.string() }), 'Saved'), 400: problem('Something does not fit'), 429: problem('Too many in a minute') },
  }),
  async (c) => {
    const who = c.req.header('cf-connecting-ip') ?? 'local'
    if (c.env.LIMITER && !(await c.env.LIMITER.limit({ key: `shares:${who}` })).success) return c.json({ error: 'Demasiados seguidos. Espera un minuto.' }, 429)
    const play = c.req.valid('json')
    if (play.home || play.away) {
      // Only matches between teams of the list, so that nobody can write something else where the names go.
      const league = (await fresh<Competition[]>(c.env, 'competitions.json', bundledCompetitions as Competition[])).find((x) => x.id === play.competition)
      if (!league || !league.teams.includes(play.home ?? '') || !league.teams.includes(play.away ?? '')) return c.json({ error: 'Ese partido no está en la lista de competiciones.' }, 400)
    }
    return c.json(await save(c.env.DB, play), 201)
  },
)

const ShareId = z.object({ id: z.string().regex(/^[a-z2-9]{8}$/) })

app.openapi(
  createRoute({ method: 'get', path: '/v1/shares/{id}', summary: 'Read a shared verdict', request: { params: ShareId }, responses: { 200: json(Share, 'The verdict'), 404: problem('It does not exist or it expired') } }),
  async (c) => {
    const found = await load(c.env.DB, c.req.valid('param').id)
    return found ? c.json(found, 200) : c.json({ error: 'Esa jugada ya no está. Se borran a los 90 días.' }, 404)
  },
)

app.openapi(
  createRoute({
    method: 'delete',
    path: '/v1/shares/{id}',
    summary: 'Delete a shared verdict',
    request: { params: ShareId, headers: z.object({ 'x-delete-key': z.string().min(10).max(60) }) },
    responses: { 204: { description: 'Deleted' }, 404: problem('It does not exist or the key is not the one given when it was saved') },
  }),
  async (c) => ((await remove(c.env.DB, c.req.valid('param').id, c.req.valid('header')['x-delete-key'])) ? c.body(null, 204) : c.json({ error: 'No se encontró esa jugada con esa clave.' }, 404)),
)

app.openapi(
  createRoute({
    method: 'post',
    path: '/v1/shares/{id}/report',
    summary: 'Report the video of a shared verdict',
    description: 'The links to videos are taken off at once. The answers stay, because they come from closed lists.',
    request: { params: ShareId },
    responses: { 204: { description: 'The videos were taken off' }, 404: problem('It does not exist or it expired') },
  }),
  async (c) => ((await report(c.env.DB, c.req.valid('param').id)) ? c.body(null, 204) : c.json({ error: 'Esa jugada ya no está.' }, 404)),
)

app.doc31('/v1/openapi.json', { openapi: '3.1.0', info: { title: 'doce', version: '1.0.0', description: 'Rates football plays with the Laws of the Game.' } })
