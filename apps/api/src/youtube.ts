import { fit, type Found, type Play } from '@doce/angles'
import type { Env } from './env.ts'

const DAY = 86_400_000
/** YouTube allows 100 searches a day. A few are left as a margin. */
const DAILY = 95

export type YoutubeState = 'ok' | 'off' | 'spent' | 'failed'
export interface Video extends Found {
  url: string
  embed: string
  fit: number
}

const pacificDay = (now: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now)

/** Takes one search from today's quota. The condition is inside the statement so that two requests cannot take the last one. */
async function spend(db: D1Database, now: number): Promise<boolean> {
  const row = await db
    .prepare('INSERT INTO quota (day, used) VALUES (?1, 1) ON CONFLICT (day) DO UPDATE SET used = used + 1 WHERE used < ?2 RETURNING used')
    .bind(pacificDay(now), DAILY)
    .first()
  return row !== null
}

interface Answer {
  items?: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string; publishedAt?: string } }[]
}

const plain = (s: string) => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>')

export async function findVideos(env: Env, words: string, play: Play, now = Date.now(), get: typeof fetch = fetch): Promise<{ state: YoutubeState; videos: Video[] }> {
  if (!env.YOUTUBE_KEY) return { state: 'off', videos: [] }
  const key = `${words}|${play.date ?? ''}`.toLowerCase()
  const kept = await env.DB.prepare('SELECT result, fetched_at FROM searches WHERE words = ?1').bind(key).first<{ result: string; fetched_at: number }>()
  let found: Found[]
  if (kept && now - kept.fetched_at < DAY) found = JSON.parse(kept.result) as Found[]
  else {
    if (!(await spend(env.DB, now))) return { state: 'spent', videos: [] }
    const q = new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '25', videoEmbeddable: 'true', safeSearch: 'moderate', q: words, key: env.YOUTUBE_KEY })
    if (play.date) q.set('publishedAfter', `${play.date}T00:00:00Z`)
    const res = await get(`https://www.googleapis.com/youtube/v3/search?${q}`).catch(() => null)
    if (!res?.ok) {
      // The address carries the key, so it never goes to the log.
      console.error('youtube search failed', res?.status ?? 'no answer')
      return { state: res?.status === 403 || res?.status === 429 ? 'spent' : 'failed', videos: [] }
    }
    const data = (await res.json()) as Answer
    found = (data.items ?? []).flatMap((i) =>
      i.id?.videoId && i.snippet ? [{ id: i.id.videoId, title: plain(i.snippet.title ?? ''), channel: plain(i.snippet.channelTitle ?? ''), published: i.snippet.publishedAt ?? '' }] : [],
    )
    await env.DB.prepare('INSERT INTO searches (words, result, fetched_at) VALUES (?1, ?2, ?3) ON CONFLICT (words) DO UPDATE SET result = ?2, fetched_at = ?3').bind(key, JSON.stringify(found), now).run()
  }
  const videos = found
    .map((f) => ({ ...f, fit: fit(f, play), url: `https://www.youtube.com/watch?v=${f.id}`, embed: `https://www.youtube-nocookie.com/embed/${f.id}?playsinline=1&rel=0` }))
    .filter((v) => v.fit >= 0.3)
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 12)
  return { state: 'ok', videos }
}
