import { z } from '@hono/zod-openapi'
import { FACTS, GUIDANCE, type FactName, type GuidanceId } from '@doce/laws'

const names = Object.keys(FACTS) as FactName[]
const guidances = Object.keys(GUIDANCE) as [GuidanceId, ...GuidanceId[]]

export const Guidance = z.enum(guidances).default('ifab').openapi({ description: 'Whose instructions to referees to follow: ifab for the Laws alone, premier for England and rfef for Spain.' })

/** Facts that somebody has settled. Each one takes only the values of its closed list. */
export const Facts = z
  .strictObject(Object.fromEntries(names.map((n) => [n, z.enum(FACTS[n] as unknown as [string, ...string[]]).optional()])) as unknown as Record<FactName, z.ZodOptional<z.ZodType<string>>>)
  .openapi('Facts', { example: { action: 'challenge', place: 'area', contact: 'clear', ballFirst: 'no' } })

export const Call = z
  .strictObject({
    restart: z.enum(['penalty', 'directFreeKick', 'indirectFreeKick', 'playOn']).optional(),
    card: z.enum(['none', 'yellow', 'red']).optional(),
  })
  .openapi('Call', { description: 'What the referee gave on the pitch.', example: { restart: 'playOn', card: 'none' } })

const Option = z.object({
  restart: z.string(),
  card: z.string(),
  against: z.string().nullable(),
  probability: z.number(),
  references: z.array(z.object({ id: z.string(), title: z.string(), says: z.string(), source: z.string(), url: z.url() })),
})

export const Verdict = z
  .object({
    options: z.array(Option),
    doubt: z.number(),
    question: z.object({ fact: z.string(), values: z.array(z.string()) }).nullable(),
    review: z.object({ right: z.number(), level: z.number().int().min(1).max(10), band: z.enum(['green', 'orange', 'red']), reviewable: z.boolean() }).nullable(),
    similar: z.array(z.object({ round: z.string(), home: z.string(), away: z.string(), minute: z.string(), call: z.string(), refereeWasRight: z.boolean(), votes: z.string(), why: z.string(), source: z.url(), likeness: z.number() })),
  })
  .openapi('Verdict')

const Team = z.string().trim().min(2).max(60)
const Day = z.iso.date()

export const AnglesQuery = z.object({
  home: Team.openapi({ example: 'Arsenal FC' }),
  away: Team.openapi({ example: 'Chelsea FC' }),
  date: Day.optional().openapi({ example: '2026-10-04' }),
  what: z.enum(['penalty', 'foul', 'red', 'handball', 'goal']).default('penalty'),
  player: z.string().trim().max(40).optional(),
  country: z.string().trim().max(30).optional(),
})

export const Angles = z
  .object({
    words: z.array(z.string()),
    youtube: z.enum(['ok', 'off', 'spent', 'failed']),
    videos: z.array(z.object({ id: z.string(), title: z.string(), channel: z.string(), published: z.string(), url: z.url(), embed: z.url(), fit: z.number() })),
    networks: z.array(z.object({ id: z.string(), name: z.string(), searchHere: z.boolean(), why: z.string(), source: z.url(), search: z.url() })),
  })
  .openapi('Angles')

export const ShareInput = z
  .strictObject({
    facts: Facts,
    call: Call,
    guidance: Guidance,
    competition: z.string().max(20).nullable().default(null),
    home: Team.nullable().default(null),
    away: Team.nullable().default(null),
    date: Day.nullable().default(null),
    minute: z.number().int().min(0).max(130).nullable().default(null),
    links: z.array(z.string().max(300)).max(6).default([]),
  })
  .openapi('ShareInput')

export const Share = z
  .object({ id: z.string(), facts: Facts, call: Call, guidance: z.string(), competition: z.string().nullable(), home: z.string().nullable(), away: z.string().nullable(), date: z.string().nullable(), minute: z.number().nullable(), links: z.array(z.string()), createdAt: z.string(), expiresAt: z.string() })
  .openapi('Share')

export const Problem = z.object({ error: z.string() }).openapi('Problem')
