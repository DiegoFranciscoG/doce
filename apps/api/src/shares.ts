import { readLink } from '@doce/angles'
import type { z } from '@hono/zod-openapi'
import type { Share, ShareInput } from './schemas.ts'

export const KEEP_DAYS = 90
const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789'

function code(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length))
  return Array.from(bytes, (b) => LETTERS[b % LETTERS.length]).join('')
}

async function digest(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('')
}

interface Row {
  id: string
  facts: string
  call: string
  guidance: string
  competition: string | null
  home: string | null
  away: string | null
  played_on: string | null
  minute: number | null
  links: string
  created_at: number
  expires_at: number
}

/** Saves a verdict. Links are rewritten to the plain address of the video, so nothing about who shared them is kept. */
export async function save(db: D1Database, s: z.infer<typeof ShareInput>, now = Date.now()): Promise<{ id: string; deleteKey: string; expiresAt: string }> {
  const links = s.links.flatMap((l) => {
    const link = readLink(l)
    return typeof link === 'string' ? [] : [link.url]
  })
  const id = code(8)
  const deleteKey = code(24)
  const expires = now + KEEP_DAYS * 86_400_000
  await db
    .prepare('INSERT INTO shares (id, facts, call, guidance, competition, home, away, played_on, minute, links, delete_hash, created_at, expires_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)')
    .bind(id, JSON.stringify(s.facts), JSON.stringify(s.call), s.guidance, s.competition, s.home, s.away, s.date, s.minute, JSON.stringify(links), await digest(deleteKey), now, expires)
    .run()
  return { id, deleteKey, expiresAt: new Date(expires).toISOString() }
}

export async function load(db: D1Database, id: string, now = Date.now()): Promise<z.infer<typeof Share> | null> {
  const r = await db.prepare('SELECT * FROM shares WHERE id = ?1 AND expires_at > ?2').bind(id, now).first<Row>()
  if (!r) return null
  return {
    id: r.id,
    facts: JSON.parse(r.facts),
    call: JSON.parse(r.call),
    guidance: r.guidance,
    competition: r.competition,
    home: r.home,
    away: r.away,
    date: r.played_on,
    minute: r.minute,
    links: JSON.parse(r.links) as string[],
    createdAt: new Date(r.created_at).toISOString(),
    expiresAt: new Date(r.expires_at).toISOString(),
  }
}

export async function remove(db: D1Database, id: string, key: string): Promise<boolean> {
  const r = await db.prepare('DELETE FROM shares WHERE id = ?1 AND delete_hash = ?2 RETURNING id').bind(id, await digest(key)).first()
  return r !== null
}

/**
 * Somebody says the video of a shared play should not be there. It is taken off at once, without asking who is right:
 * it is the only part that another person chose freely. The answers come from closed lists and stay.
 */
export async function report(db: D1Database, id: string): Promise<boolean> {
  return (await db.prepare("UPDATE shares SET links = '[]' WHERE id = ?1 RETURNING id").bind(id).first()) !== null
}

/** Deletes what has expired. Runs once a day. */
export async function clean(db: D1Database, now = Date.now()): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM shares WHERE expires_at <= ?1').bind(now),
    db.prepare('DELETE FROM searches WHERE fetched_at <= ?1').bind(now - 86_400_000),
    db.prepare('DELETE FROM quota WHERE day < ?1').bind(new Date(now - 7 * 86_400_000).toISOString().slice(0, 10)),
  ])
}
