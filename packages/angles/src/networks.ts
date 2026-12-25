export type NetworkId = 'youtube' | 'tiktok' | 'x' | 'instagram' | 'facebook'

export interface Network {
  id: NetworkId
  name: string
  /** The program can ask the network for results. When false, the search opens on the network's own page. */
  searchHere: boolean
  /** Why it works that way, for the person to read. */
  why: string
  /** Page where the network says so. */
  source: string
}

/** What each network lets an app do with its videos, as of 25 December 2026. None of them allows downloading. */
export const NETWORKS: Record<NetworkId, Network> = {
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    searchHere: true,
    why: 'Permite buscar y reproducir dentro de otras aplicaciones, con 100 búsquedas al día. No permite descargar.',
    source: 'https://developers.google.com/youtube/v3/determine_quota_cost',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    searchHere: false,
    why: 'Se puede reproducir aquí con el enlace. Su buscador para programas es solo para investigadores aprobados.',
    source: 'https://developers.tiktok.com/docs/en/research-api-faq',
  },
  x: {
    id: 'x',
    name: 'X',
    searchHere: false,
    why: 'Se puede ver aquí con el enlace. Buscar desde un programa cuesta dinero por cada publicación leída.',
    source: 'https://docs.x.com/x-api/getting-started/pricing',
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    searchHere: false,
    why: 'Se puede ver aquí con el enlace. Solo deja buscar etiquetas, y a cuentas de empresa revisadas por Meta.',
    source: 'https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-facebook-login/hashtag-search',
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    searchHere: false,
    why: 'Se puede ver aquí con el enlace si el video es público. No ofrece un buscador de videos para programas.',
    source: 'https://developers.facebook.com/docs/graph-api/reference/oembed-video/',
  },
}

export interface Link {
  network: NetworkId
  id: string
  /** Address without tracking or session data. */
  url: string
  /** Official player that can be shown inside the app. */
  embed: string
  /** Second where the link asks to start. */
  start: number
}

export type LinkError = 'notALink' | 'unknownSite' | 'shortLink' | 'notAVideo'

const ok = (network: NetworkId, id: string, url: string, embed: string, start = 0): Link => ({ network, id, url, embed, start })

function seconds(value: string | null): number {
  if (!value) return 0
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value)
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0
}

/** Recognises a video link from any of the networks, or says what is wrong with it. */
export function readLink(text: string): Link | LinkError {
  let u: URL
  try {
    u = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`)
  } catch {
    return 'notALink'
  }
  const host = u.hostname.toLowerCase().replace(/^(?:www|m|mobile|web)\./, '')
  if (!host.includes('.')) return 'notALink'
  const path = u.pathname.split('/').filter(Boolean)

  if (host === 'youtu.be' || host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = host === 'youtu.be' ? path[0] : path[0] === 'watch' ? u.searchParams.get('v') : ['shorts', 'embed', 'live'].includes(path[0] ?? '') ? path[1] : null
    if (!id || !/^[\w-]{11}$/.test(id)) return 'notAVideo'
    const start = seconds(u.searchParams.get('t') ?? u.searchParams.get('start'))
    return ok('youtube', id, `https://www.youtube.com/watch?v=${id}`, `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0${start ? `&start=${start}` : ''}`, start)
  }
  if (host === 'vm.tiktok.com' || host === 'vt.tiktok.com' || host === 't.co' || host === 'fb.watch') return 'shortLink'
  if (host === 'tiktok.com') {
    if (path[0] === 't') return 'shortLink'
    const at = path.indexOf('video')
    const id = at >= 0 ? path[at + 1] : null
    if (!id || !/^\d{8,25}$/.test(id)) return 'notAVideo'
    return ok('tiktok', id, `https://www.tiktok.com/${path[0]!.startsWith('@') ? path[0] : '@'}/video/${id}`, `https://www.tiktok.com/player/v1/${id}?rel=0`)
  }
  if (host === 'x.com' || host === 'twitter.com') {
    const at = path.indexOf('status')
    const id = at >= 0 ? path[at + 1] : null
    if (!id || !/^\d{5,25}$/.test(id)) return 'notAVideo'
    return ok('x', id, `https://x.com/i/status/${id}`, `https://platform.twitter.com/embed/Tweet.html?id=${id}&dnt=true`)
  }
  if (host === 'instagram.com') {
    const at = path.findIndex((p) => p === 'p' || p === 'reel' || p === 'reels' || p === 'tv')
    const id = at >= 0 ? path[at + 1] : null
    if (!id || !/^[\w-]{5,40}$/.test(id)) return 'notAVideo'
    const kind = path[at] === 'p' ? 'p' : 'reel'
    return ok('instagram', id, `https://www.instagram.com/${kind}/${id}/`, `https://www.instagram.com/${kind}/${id}/embed/`)
  }
  if (host === 'facebook.com') {
    if (path[0] === 'share') return 'shortLink'
    const at = path.findIndex((p) => p === 'videos' || p === 'reel')
    const id = path[0] === 'watch' ? u.searchParams.get('v') : at >= 0 ? path.slice(at + 1).findLast((p) => /^\d+$/.test(p)) : null
    if (!id || !/^\d{5,25}$/.test(id)) return 'notAVideo'
    const url = `https://www.facebook.com/watch/?v=${id}`
    return ok('facebook', id, url, `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}&show_text=false`)
  }
  return 'unknownSite'
}

const SEARCH: Record<NetworkId, (q: string) => string> = {
  youtube: (q) => `https://www.youtube.com/results?search_query=${q}`,
  tiktok: (q) => `https://www.tiktok.com/search/video?q=${q}`,
  x: (q) => `https://x.com/search?q=${q}&f=media`,
  instagram: (q) => `https://www.instagram.com/explore/search/keyword/?q=${q}`,
  facebook: (q) => `https://www.facebook.com/search/videos/?q=${q}`,
}

/** The network's own search page, for the ones that do not let other programs search. */
export const searchPage = (network: NetworkId, words: string) => SEARCH[network](encodeURIComponent(words))
