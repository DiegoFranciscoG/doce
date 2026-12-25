import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { fit, NETWORKS, readLink, searches, searchPage, shortName, type Link } from '../src/index.ts'

describe('links', () => {
  test.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m5s&pp=abc', 'youtube', 'dQw4w9WgXcQ', 65],
    ['https://youtu.be/dQw4w9WgXcQ?si=xyz', 'youtube', 'dQw4w9WgXcQ', 0],
    ['youtube.com/shorts/dQw4w9WgXcQ', 'youtube', 'dQw4w9WgXcQ', 0],
    ['https://www.tiktok.com/@premierleague/video/7412345678901234567?is_from_webapp=1', 'tiktok', '7412345678901234567', 0],
    ['https://twitter.com/LaLiga/status/1840000000000000000?s=20', 'x', '1840000000000000000', 0],
    ['https://www.instagram.com/laliga/reel/DBcdEfGhIjK/?igsh=abc', 'instagram', 'DBcdEfGhIjK', 0],
    ['https://www.facebook.com/watch/?v=1234567890123456', 'facebook', '1234567890123456', 0],
    ['https://m.facebook.com/LaLiga/videos/un-titulo/1234567890123456/', 'facebook', '1234567890123456', 0],
  ])('%s', (text, network, id, start) => {
    expect(readLink(text)).toMatchObject({ network, id, start })
  })

  test('drops what identifies the person who shared it', () => {
    const l = readLink('https://www.instagram.com/reel/DBcdEfGhIjK/?igsh=secreto&utm_source=x') as Link
    expect(l.url + l.embed).not.toMatch(/secreto|utm/)
  })

  test.each([
    ['hola', 'notALink'],
    ['https://example.com/video', 'unknownSite'],
    ['https://vm.tiktok.com/ZMabc/', 'shortLink'],
    ['https://www.youtube.com/@LaLiga', 'notAVideo'],
    ['https://x.com/LaLiga', 'notAVideo'],
    ['https://youtube.com.example.com/watch?v=dQw4w9WgXcQ', 'unknownSite'],
  ])('%s is rejected as %s', (text, reason) => {
    expect(readLink(text)).toBe(reason)
  })
})

test('every network says why it works that way, with its source', () => {
  for (const n of Object.values(NETWORKS)) {
    expect(n.why.length).toBeGreaterThan(30)
    expect(n.source).toMatch(/^https:\/\//)
    expect(searchPage(n.id, 'Betis Sevilla penal')).toContain('Betis%20Sevilla%20penal')
  }
})

test.each([
  ['Real Betis Balompié', 'Real Betis'],
  ['Club Atlético de Madrid', 'Atlético de Madrid'],
  ['1. FC Köln', 'Köln'],
  ['Brighton & Hove Albion FC', 'Brighton & Hove Albion'],
  ['Barcelona SC (ECU)', 'Barcelona'],
])('%s is searched as %s', (full, short) => {
  expect(shortName(full)).toBe(short)
})

test('no team is left without a name to search', () => {
  const index = JSON.parse(readFileSync(new URL('../../competitions/data/competitions.json', import.meta.url), 'utf8')) as { teams: string[] }[]
  for (const t of index.flatMap((c) => c.teams)) expect(shortName(t).length, t).toBeGreaterThanOrEqual(2)
})

test('searches in the language of the league and in Spanish', () => {
  expect(searches({ home: 'Arsenal FC', away: 'Chelsea FC', what: 'penalty', country: 'Inglaterra', player: 'Saka' })).toEqual([
    'Arsenal Chelsea penalty Saka',
    'Arsenal Chelsea penal Saka',
  ])
})

test('ranks by teams and date, and throws away what was published before the match', () => {
  const play = { home: 'Arsenal FC', away: 'Chelsea FC', what: 'penalty', date: '2026-10-04' } as const
  const good = fit({ id: '1', title: 'Arsenal v Chelsea: was it a penalty?', channel: '', published: '2026-10-05T10:00:00Z' }, play)
  const loose = fit({ id: '2', title: 'Best goals of the weekend', channel: '', published: '2026-10-05T10:00:00Z' }, play)
  const old = fit({ id: '3', title: 'Arsenal v Chelsea penalty', channel: '', published: '2025-01-05T10:00:00Z' }, play)
  expect(good).toBeGreaterThan(0.8)
  expect(loose).toBeLessThan(0.3)
  expect(old).toBe(0)
})
