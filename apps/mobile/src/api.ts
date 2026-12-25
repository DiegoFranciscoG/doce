import type { NetworkId } from '@doce/angles'
import type { Competition, CompetitionFile } from '@doce/competitions'
import type { Call } from '@doce/laws'
import { isWeb } from './theme'
import type { Facts } from './flow'

/**
 * The web version lives next to its API. The phone needs the whole address, set when the app is built.
 * "none" is for a copy of the web without a service behind it: what needs one is not offered there.
 */
const SET = process.env.EXPO_PUBLIC_API
const ROOT = SET === 'none' ? null : SET || (isWeb ? '' : null)
const DATA = process.env.EXPO_PUBLIC_DATA ?? 'https://raw.githubusercontent.com/DiegoFranciscoG/doce/datos'

export interface FoundVideo {
  id: string
  title: string
  channel: string
  published: string
  url: string
  embed: string
  fit: number
}

export interface Angles {
  words: string[]
  youtube: 'ok' | 'off' | 'spent' | 'failed'
  videos: FoundVideo[]
  networks: { id: NetworkId; name: string; searchHere: boolean; why: string; source: string; search: string }[]
}

export interface Shared {
  id: string
  facts: Facts
  call: Call
  guidance: string
  competition: string | null
  home: string | null
  away: string | null
  date: string | null
  minute: number | null
  links: string[]
  createdAt: string
  expiresAt: string
}

export const hasApi = ROOT !== null

async function get<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(12_000) })
  if (!res.ok) throw new Error(`${res.status}`)
  // A page host without the API answers with a page, not with data.
  if (!res.headers.get('content-type')?.includes('json') && !url.includes('raw.githubusercontent.com')) throw new Error('not data')
  return (await res.json()) as T
}

const query = (o: Record<string, string | null | undefined>) => new URLSearchParams(Object.entries(o).filter((e): e is [string, string] => Boolean(e[1]))).toString()

export const findAngles = (play: Record<string, string | null | undefined>) => get<Angles>(`${ROOT}/v1/angles?${query(play)}`)
export const readShare = (id: string) => get<Shared>(`${ROOT}/v1/shares/${encodeURIComponent(id)}`)
export const saveShare = (body: unknown) =>
  get<{ id: string; deleteKey: string; expiresAt: string }>(`${ROOT}/v1/shares`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

export const deleteShare = (id: string, key: string) => done(`${ROOT}/v1/shares/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-delete-key': key } })
export const reportShare = (id: string) => done(`${ROOT}/v1/shares/${encodeURIComponent(id)}/report`, { method: 'POST' })

async function done(url: string, init: RequestInit): Promise<void> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(12_000) })
  if (!res.ok) throw new Error(`${res.status}`)
}

/** The freshest list there is: the one the daily job published, or the one that came with the app. */
export async function competitions(bundled: Competition[]): Promise<Competition[]> {
  return get<Competition[]>(`${DATA}/competitions.json`).catch(() => bundled)
}

export async function fixtures(id: string): Promise<CompetitionFile | null> {
  return get<CompetitionFile>(`${DATA}/fixtures/${id}.json`).catch(() => (isWeb ? get<CompetitionFile>(`${process.env.EXPO_BASE_URL ?? ''}/data/fixtures/${id}.json`).catch(() => null) : null))
}
